package main

import "testing"

func TestEvaluateValid(t *testing.T) {
	cases := []struct {
		expr string
		want float64
	}{
		{"2+2", 4},
		{"10-5", 5},
		{"3*4", 12},
		{"10/2", 5},
		{"2^3", 8},
		{"sqrt(144)", 12},
		{"sqrt(144)+2^3", 20},
		{"(2+3)*4", 20},
		{"2^3^2", 512},
		{"3.5+1.5", 5},
		{"-5+10", 5},
		{"10/(5-5+2)", 5},
	}

	for _, c := range cases {
		got, err := Evaluate(c.expr)
		if err != nil {
			t.Errorf("Evaluate(%q) returned unexpected error: %v", c.expr, err)
			continue
		}
		if got != c.want {
			t.Errorf("Evaluate(%q) = %v, want %v", c.expr, got, c.want)
		}
	}
}

func TestEvaluateErrors(t *testing.T) {
	cases := []string{
		"10/0",
		"5/(2-2)",
		"sqrt(-1)",
		"abc",
		"2+",
		"(2+3",
		"",
		"2^^3",
	}

	for _, expr := range cases {
		if _, err := Evaluate(expr); err == nil {
			t.Errorf("Evaluate(%q) expected an error, got none", expr)
		}
	}
}

// TestEvaluatePercent covers calculator-style percent semantics: % always
// means percentage, never modulo. See instructions.txt "Iteration 2" for the
// full rule set this implements.
func TestEvaluatePercent(t *testing.T) {
	t.Run("standalone percent converts to a fraction", func(t *testing.T) {
		got, err := Evaluate("50%")
		if err != nil {
			t.Fatalf("Evaluate(%q) returned unexpected error: %v", "50%", err)
		}
		if got != 0.5 {
			t.Errorf("Evaluate(%q) = %v, want %v", "50%", got, 0.5)
		}
	})

	t.Run("percent after each binary operator", func(t *testing.T) {
		cases := []struct {
			expr string
			want float64
		}{
			{"200+10%", 220},  // a + (a * b/100)
			{"200-10%", 180},  // a - (a * b/100)
			{"200*10%", 20},   // a * (b/100)
			{"200/10%", 2000}, // a / (b/100)
		}

		for _, c := range cases {
			got, err := Evaluate(c.expr)
			if err != nil {
				t.Errorf("Evaluate(%q) returned unexpected error: %v", c.expr, err)
				continue
			}
			if got != c.want {
				t.Errorf("Evaluate(%q) = %v, want %v", c.expr, got, c.want)
			}
		}
	})

	t.Run("percent inside nested parentheses", func(t *testing.T) {
		got, err := Evaluate("(200+10%)*2")
		if err != nil {
			t.Fatalf("Evaluate(%q) returned unexpected error: %v", "(200+10%)*2", err)
		}
		if got != 440 {
			t.Errorf("Evaluate(%q) = %v, want %v", "(200+10%)*2", got, 440.0)
		}
	})

	t.Run("chained percent applies cumulatively", func(t *testing.T) {
		got, err := Evaluate("50%%")
		if err != nil {
			t.Fatalf("Evaluate(%q) returned unexpected error: %v", "50%%", err)
		}
		if got != 0.005 {
			t.Errorf("Evaluate(%q) = %v, want %v", "50%%", got, 0.005)
		}
	})

	t.Run("malformed percent expressions return an error", func(t *testing.T) {
		cases := []string{
			"%200",
			"200%%%+",
			"%",
			"5+%3",
		}

		for _, expr := range cases {
			if _, err := Evaluate(expr); err == nil {
				t.Errorf("Evaluate(%q) expected an error, got none", expr)
			}
		}
	})
}

// TestEvaluateComplexExpressions covers expressions that combine parentheses,
// power, sqrt, and percent in a single evaluation, mirroring the equivalent
// end-to-end cases exercised in the frontend's App.test.tsx.
func TestEvaluateComplexExpressions(t *testing.T) {
	cases := []struct {
		expr string
		want float64
	}{
		{"(2*3)^3+(sqrt(81))", 225}, // (2*3)=6, 6^3=216, sqrt(81)=9, 216+9=225
		{"(10-4)^2/(3+3)", 6},       // (10-4)=6, 6^2=36, (3+3)=6, 36/6=6
		{"(200+10%)*sqrt(4)", 440},  // 200+10%=220, sqrt(4)=2, 220*2=440
	}

	for _, c := range cases {
		got, err := Evaluate(c.expr)
		if err != nil {
			t.Errorf("Evaluate(%q) returned unexpected error: %v", c.expr, err)
			continue
		}
		if got != c.want {
			t.Errorf("Evaluate(%q) = %v, want %v", c.expr, got, c.want)
		}
	}
}

func TestFormatResult(t *testing.T) {
	cases := []struct {
		value float64
		want  string
	}{
		{4, "4"},
		{5.5, "5.5"},
		{-2, "-2"},
		{0.1, "0.1"},
	}

	for _, c := range cases {
		if got := FormatResult(c.value); got != c.want {
			t.Errorf("FormatResult(%v) = %q, want %q", c.value, got, c.want)
		}
	}
}
