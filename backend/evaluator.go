package main

import (
	"errors"
	"fmt"
	"math"
	"strconv"
	"strings"
	"unicode"
)

type tokenType int

const (
	tokNumber tokenType = iota
	tokPlus
	tokMinus
	tokStar
	tokSlash
	tokPercent
	tokCaret
	tokLParen
	tokRParen
	tokSqrt
	tokEOF
)

type token struct {
	typ tokenType
	num float64
}

func tokenize(expr string) ([]token, error) {
	var tokens []token
	runes := []rune(expr)
	i := 0

	for i < len(runes) {
		ch := runes[i]

		switch {
		case unicode.IsSpace(ch):
			i++
		case ch == '+':
			tokens = append(tokens, token{typ: tokPlus})
			i++
		case ch == '-':
			tokens = append(tokens, token{typ: tokMinus})
			i++
		case ch == '*':
			tokens = append(tokens, token{typ: tokStar})
			i++
		case ch == '/':
			tokens = append(tokens, token{typ: tokSlash})
			i++
		case ch == '%':
			tokens = append(tokens, token{typ: tokPercent})
			i++
		case ch == '^':
			tokens = append(tokens, token{typ: tokCaret})
			i++
		case ch == '(':
			tokens = append(tokens, token{typ: tokLParen})
			i++
		case ch == ')':
			tokens = append(tokens, token{typ: tokRParen})
			i++
		case unicode.IsDigit(ch) || ch == '.':
			start := i
			for i < len(runes) && (unicode.IsDigit(runes[i]) || runes[i] == '.') {
				i++
			}
			numStr := string(runes[start:i])
			value, err := strconv.ParseFloat(numStr, 64)
			if err != nil {
				return nil, fmt.Errorf("invalid number %q", numStr)
			}
			tokens = append(tokens, token{typ: tokNumber, num: value})
		case unicode.IsLetter(ch):
			start := i
			for i < len(runes) && unicode.IsLetter(runes[i]) {
				i++
			}
			word := strings.ToLower(string(runes[start:i]))
			if word != "sqrt" {
				return nil, fmt.Errorf("unknown token %q", word)
			}
			tokens = append(tokens, token{typ: tokSqrt})
		default:
			return nil, fmt.Errorf("unexpected character %q", ch)
		}
	}

	tokens = append(tokens, token{typ: tokEOF})
	return tokens, nil
}

// parser is a recursive-descent parser/evaluator for arithmetic expressions
// supporting +, -, *, /, ^ (right-associative), % (calculator-style percent,
// never modulo), sqrt(...) and parentheses.
type parser struct {
	tokens []token
	pos    int
}

func (p *parser) peek() token {
	return p.tokens[p.pos]
}

func (p *parser) advance() token {
	t := p.tokens[p.pos]
	p.pos++
	return t
}

// parseExpression handles + and -. A term produced by a bare percent chain
// (e.g. "10%" with no * or / applied to it) is resolved relative to the
// running left operand: "a + b%" means "a plus b percent of a", per standard
// calculator convention, not "a plus (b/100)".
func (p *parser) parseExpression() (float64, error) {
	left, _, err := p.parseTerm()
	if err != nil {
		return 0, err
	}

	for {
		switch p.peek().typ {
		case tokPlus:
			p.advance()
			right, rightIsPercent, err := p.parseTerm()
			if err != nil {
				return 0, err
			}
			if rightIsPercent {
				left += left * right
			} else {
				left += right
			}
		case tokMinus:
			p.advance()
			right, rightIsPercent, err := p.parseTerm()
			if err != nil {
				return 0, err
			}
			if rightIsPercent {
				left -= left * right
			} else {
				left -= right
			}
		default:
			return left, nil
		}
	}
}

// parseTerm handles * and /. A percent-tagged factor (e.g. "10%") is used
// directly as its folded fraction (b/100) here: "a * b%" means "a * (b/100)".
// Once a factor is combined via * or /, the result is a plain product and no
// longer carries the "bare percent" flag up to parseExpression.
func (p *parser) parseTerm() (float64, bool, error) {
	value, isPercent, err := p.parsePercent()
	if err != nil {
		return 0, false, err
	}

	for {
		switch p.peek().typ {
		case tokStar:
			p.advance()
			right, _, err := p.parsePercent()
			if err != nil {
				return 0, false, err
			}
			value *= right
			isPercent = false
		case tokSlash:
			p.advance()
			right, _, err := p.parsePercent()
			if err != nil {
				return 0, false, err
			}
			if right == 0 {
				return 0, false, errors.New("division by zero")
			}
			value /= right
			isPercent = false
		default:
			return value, isPercent, nil
		}
	}
}

// parsePercent handles the postfix % operator: it folds a power-level value
// by dividing by 100 for each % encountered (chained "%%" applies cumulatively
// to its own result, e.g. "50%%" -> 0.5 -> 0.005). The returned bool reports
// whether at least one % was applied, so parseTerm/parseExpression can decide
// how to combine it with a preceding operator.
func (p *parser) parsePercent() (float64, bool, error) {
	value, err := p.parsePower()
	if err != nil {
		return 0, false, err
	}

	isPercent := false
	for p.peek().typ == tokPercent {
		p.advance()
		value /= 100
		isPercent = true
	}

	return value, isPercent, nil
}

func (p *parser) parsePower() (float64, error) {
	base, err := p.parseUnary()
	if err != nil {
		return 0, err
	}

	if p.peek().typ == tokCaret {
		p.advance()
		exponent, err := p.parsePower() // right-associative
		if err != nil {
			return 0, err
		}
		if base == 0 && exponent < 0 {
			return 0, errors.New("division by zero")
		}
		return math.Pow(base, exponent), nil
	}

	return base, nil
}

func (p *parser) parseUnary() (float64, error) {
	if p.peek().typ == tokMinus {
		p.advance()
		value, err := p.parseUnary()
		if err != nil {
			return 0, err
		}
		return -value, nil
	}
	if p.peek().typ == tokPlus {
		p.advance()
		return p.parseUnary()
	}
	return p.parsePrimary()
}

func (p *parser) parsePrimary() (float64, error) {
	tok := p.advance()

	switch tok.typ {
	case tokNumber:
		return tok.num, nil
	case tokLParen:
		value, err := p.parseExpression()
		if err != nil {
			return 0, err
		}
		if p.peek().typ != tokRParen {
			return 0, errors.New("invalid expression")
		}
		p.advance()
		return value, nil
	case tokSqrt:
		if p.peek().typ != tokLParen {
			return 0, errors.New("invalid expression")
		}
		p.advance()
		value, err := p.parseExpression()
		if err != nil {
			return 0, err
		}
		if p.peek().typ != tokRParen {
			return 0, errors.New("invalid expression")
		}
		p.advance()
		if value < 0 {
			return 0, errors.New("cannot take square root of a negative number")
		}
		return math.Sqrt(value), nil
	default:
		return 0, errors.New("invalid expression")
	}
}

// Evaluate parses and computes the result of an arithmetic expression string,
// e.g. "2+2", "sqrt(144)+2^3", "10/(5-5)".
func Evaluate(expr string) (float64, error) {
	expr = strings.TrimSpace(expr)
	if expr == "" {
		return 0, errors.New("invalid expression")
	}

	tokens, err := tokenize(expr)
	if err != nil {
		return 0, errors.New("invalid expression")
	}

	p := &parser{tokens: tokens}
	result, err := p.parseExpression()
	if err != nil {
		return 0, err
	}

	if p.peek().typ != tokEOF {
		return 0, errors.New("invalid expression")
	}

	if math.IsNaN(result) {
		return 0, errors.New("invalid expression")
	}
	if math.IsInf(result, 0) {
		return 0, errors.New("division by zero")
	}

	return result, nil
}

// FormatResult renders a float64 using the shortest decimal representation
// that round-trips exactly, avoiding trailing zeros (e.g. 4 instead of 4.000000).
func FormatResult(value float64) string {
	return strconv.FormatFloat(value, 'f', -1, 64)
}
