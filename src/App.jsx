import { useState, useEffect } from "react";

const INCOME_TIERS = [
  { min: 50000000, multiplier: 12.0 },
  { min: 10000000, multiplier: 8.0 },
  { min: 5000000, multiplier: 5.5 },
  { min: 2000000, multiplier: 3.5 },
  { min: 1000000, multiplier: 2.5 },
  { min: 500000, multiplier: 1.6 },
  { min: 350000, multiplier: 1.3 },
  { min: 200000, multiplier: 1.0 },
  { min: 100000, multiplier: 0.75 },
  { min: 0, multiplier: 0.5 },
];

const ENTITY_TYPES = ["S-Corp", "LLC", "Sole Prop"];

const QUESTIONS = [
  {
    id: "entity_structure",
    label: "Entity structure",
    question: "Have you reviewed your entity structure in the last 2 years?",
    baseSavings: 2500,
    calc: (answer, entity, mult) => {
      if (answer === "Yes") return 0;
      return (entity === "S-Corp" ? 2500 * 0.5 : 2500 * 1.5) * mult;
    },
  },
  {
    id: "salary_optimization",
    label: "Salary optimization",
    question: "Do you regularly review your owner salary vs. distribution split?",
    baseSavings: 3000,
    calc: (answer, entity, mult) => {
      if (answer === "Yes") return 0;
      return (entity === "S-Corp" ? 3000 : 0) * mult;
    },
  },
  {
    id: "retirement",
    label: "Retirement contributions",
    question: "Are you maximizing retirement contributions (Solo 401k / SEP-IRA)?",
    baseSavings: 4000,
    calc: (answer, _entity, mult) => (answer === "Yes" ? 0 : 4000 * mult),
  },
  {
    id: "quarterly",
    label: "Quarterly estimates",
    question: "Do you base quarterly estimates on projected income (not just safe harbor)?",
    baseSavings: 1500,
    calc: (answer, _entity, mult) => (answer === "Yes" ? 0 : 1500 * mult),
  },
  {
    id: "equipment",
    label: "Equipment timing",
    question: "Do you time equipment purchases around your tax strategy?",
    baseSavings: 2000,
    calc: (answer, _entity, mult) => (answer === "Yes" ? 0 : 2000 * mult),
  },
  {
    id: "deductions",
    label: "Deduction tracking",
    question: "Do you track all eligible deductions (mileage, home office, CE, software)?",
    baseSavings: 1500,
    calc: (answer, _entity, mult) => (answer === "Yes" ? 0 : 1500 * mult),
  },
  {
    id: "health_insurance",
    label: "Health insurance",
    question: "Are you deducting health insurance premiums for yourself and dependents?",
    baseSavings: 1200,
    calc: (answer, _entity, mult) => (answer === "Yes" ? 0 : 1200 * mult),
  },
  {
    id: "planning",
    label: "Year-round planning",
    question: "Do you do tax planning throughout the year (not just at filing time)?",
    baseSavings: 2500,
    calc: (answer, _entity, mult) => (answer === "Yes" ? 0 : 2500 * mult),
  },
];

const BOOKING_URL =
  "https://calendly.com/d/cv8g-623-fnn/flychain-taxes-intro-call?utm_source=flychain&utm_medium=calculator&utm_campaign=tax_season_2026";

function getMultiplier(income) {
  if (income <= 0) return 0;
  for (const tier of INCOME_TIERS) {
    if (income >= tier.min) return tier.multiplier;
  }
  return 0.5;
}

function getIncomeMessage(income) {
  if (income >= 5000000)
    return "At this practice size, proactive tax strategy is one of the highest-leverage financial decisions you can make.";
  if (income >= 1000000)
    return "At your income level, the savings potential is substantial. Practices in this range routinely save well into six figures with the right strategy.";
  if (income >= 500000)
    return "At your income level, the savings potential is significant — often well above $15,000 per year.";
  if (income >= 250000)
    return "At your income level, the savings potential is likely on the higher end of that range.";
  if (income >= 150000)
    return "At your income level, there are likely meaningful opportunities to reduce what you owe.";
  return "Even at more modest income levels, these strategies can add up to significant savings over time.";
}

function formatCurrency(n) {
  return "$" + (Math.round(n / 100) * 100).toLocaleString("en-US");
}

function ToggleButton({ value, onChange }) {
  return (
    <div className="flex rounded-lg overflow-hidden border-2 border-indigo-200 w-32 shrink-0">
      <button
        onClick={() => onChange("Yes")}
        className={`flex-1 py-2 px-3 text-sm font-semibold transition-all duration-200 ${
          value === "Yes"
            ? "bg-indigo-600 text-white"
            : "bg-white text-slate-400 hover:bg-indigo-50"
        }`}
      >
        Yes
      </button>
      <button
        onClick={() => onChange("No")}
        className={`flex-1 py-2 px-3 text-sm font-semibold transition-all duration-200 ${
          value === "No"
            ? "bg-indigo-600 text-white"
            : "bg-white text-slate-400 hover:bg-indigo-50"
        }`}
      >
        No
      </button>
    </div>
  );
}

function AnimatedNumber({ value, duration = 600 }) {
  const [display, setDisplay] = useState(value);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    setIsAnimating(true);
    const start = display;
    const end = value;
    const startTime = performance.now();

    function animate(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (end - start) * eased);
      setDisplay(current);
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsAnimating(false);
      }
    }

    requestAnimationFrame(animate);
  }, [value]);

  return (
    <span className={isAnimating ? "opacity-90" : "opacity-100"}>
      {formatCurrency(display)}
    </span>
  );
}

export default function FlychainTaxCalculator() {
  const [income, setIncome] = useState(300000);
  const [incomeInput, setIncomeInput] = useState("300,000");
  const [entity, setEntity] = useState("S-Corp");
  const [answers, setAnswers] = useState(
    Object.fromEntries(QUESTIONS.map((q) => [q.id, null]))
  );
  const [showResults, setShowResults] = useState(false);

  const multiplier = getMultiplier(income);

  const totalSavings = QUESTIONS.reduce((sum, q) => {
    const answer = answers[q.id] || "No";
    return sum + q.calc(answer, entity, multiplier);
  }, 0);

  const roundedTotal = Math.round(totalSavings / 100) * 100;
  const allAnswered = Object.values(answers).every((a) => a !== null);

  function handleIncomeChange(e) {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    const num = parseInt(raw) || 0;
    setIncome(num);
    setIncomeInput(num > 0 ? num.toLocaleString("en-US") : "");
  }

  function handleIncomeBlur() {
    if (income > 0) {
      setIncomeInput(income.toLocaleString("en-US"));
    }
  }

  function handleAnswer(id, value) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }

  function handleCalculate() {
    setShowResults(true);
  }

  const unansweredCount = Object.values(answers).filter(
    (a) => a === null
  ).length;

  return (
    <div
      className="min-h-screen flex items-start justify-center py-8 px-4"
      style={{
        background: "linear-gradient(135deg, #EEF2FF 0%, #F5F3FF 50%, #EDE9FE 100%)",
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      <link
        href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display&display=swap"
        rel="stylesheet"
      />

      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="bg-white rounded-t-2xl px-8 pt-8 pb-4">
          <div className="flex items-center gap-3 mb-1">
            <img
              src="/logo.png"
              alt="Flychain Logo"
              className="w-7 h-7 rounded-lg object-cover"
            />
            <span
              className="text-sm font-semibold tracking-wide text-indigo-600 uppercase"
            >
              Flychain Taxes
            </span>
          </div>
        </div>

        <div
          className="px-8 py-8"
          style={{
            background: "linear-gradient(135deg, #3730A3 0%, #4F46E5 100%)",
          }}
        >
          <h1
            className="text-white text-3xl font-bold mb-2"
            style={{ fontFamily: "'DM Serif Display', serif" }}
          >
            Missed Savings Tax Gap Calculator
          </h1>
          <p className="text-indigo-200 text-base">
            See how much you could save with proactive tax planning
          </p>
        </div>

        {/* Practice Info */}
        <div className="bg-white px-8 py-6 border-b border-indigo-100">
          <h2 className="text-sm font-bold text-indigo-900 uppercase tracking-wider mb-5">
            About Your Practice
          </h2>
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              <label className="text-slate-700 text-sm font-medium sm:w-64 shrink-0">
                Annual net income (approximate)
              </label>
              <div className="relative w-full sm:w-48">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                  $
                </span>
                <input
                  type="text"
                  value={incomeInput}
                  onChange={handleIncomeChange}
                  onBlur={handleIncomeBlur}
                  className="w-full pl-7 pr-3 py-2.5 border-2 border-indigo-200 rounded-lg text-indigo-700 font-semibold focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
              <label className="text-slate-700 text-sm font-medium sm:w-64 shrink-0">
                Current entity type
              </label>
              <div className="flex rounded-lg overflow-hidden border-2 border-indigo-200">
                {ENTITY_TYPES.map((type) => (
                  <button
                    key={type}
                    onClick={() => setEntity(type)}
                    className={`px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                      entity === type
                        ? "bg-indigo-600 text-white"
                        : "bg-white text-slate-500 hover:bg-indigo-50"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Questions */}
        <div className="bg-white px-8 py-6">
          <h2 className="text-sm font-bold text-indigo-900 uppercase tracking-wider mb-2">
            Tax Planning Assessment
          </h2>
          <p className="text-slate-500 text-sm mb-5">
            Answer each question — your results update automatically.
          </p>
          <div className="space-y-1">
            {QUESTIONS.map((q, i) => {
              const itemSavings = q.calc(
                answers[q.id] || "No",
                entity,
                multiplier
              );
              return (
                <div
                  key={q.id}
                  className={`flex flex-col sm:flex-row sm:items-center gap-3 py-3.5 px-4 rounded-xl transition-all duration-300 ${
                    answers[q.id] === null
                      ? "bg-slate-50"
                      : answers[q.id] === "No"
                      ? "bg-red-50/50"
                      : "bg-emerald-50/50"
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-800 text-sm leading-relaxed">
                      {q.question}
                    </p>
                    <span className="text-xs text-indigo-300 font-medium">
                      {q.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {answers[q.id] === "No" && itemSavings > 0 && (
                      <span className="text-xs font-semibold text-red-400 whitespace-nowrap">
                        +{formatCurrency(itemSavings)}
                      </span>
                    )}
                    {answers[q.id] === "No" && itemSavings === 0 && (
                      <span className="text-xs font-medium text-slate-300 whitespace-nowrap">
                        N/A
                      </span>
                    )}
                    {answers[q.id] === "Yes" && (
                      <span className="text-xs font-semibold text-emerald-500 whitespace-nowrap">
                        ✓
                      </span>
                    )}
                    <ToggleButton
                      value={answers[q.id]}
                      onChange={(v) => handleAnswer(q.id, v)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Results */}
        {!showResults && (
          <div className="bg-white px-8 py-6 border-t border-indigo-100">
            <button
              onClick={handleCalculate}
              className="w-full py-4 rounded-xl font-bold text-lg text-white transition-all duration-300 hover:shadow-lg hover:shadow-indigo-200 active:scale-[0.98]"
              style={{
                background:
                  "linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)",
              }}
            >
              Calculate My Savings Gap
            </button>
            {unansweredCount > 0 && (
              <p className="text-center text-xs text-slate-400 mt-2">
                {unansweredCount} question{unansweredCount > 1 ? "s" : ""}{" "}
                unanswered — unanswered questions are treated as "No"
              </p>
            )}
          </div>
        )}

        {showResults && (
          <>
            <div
              className="px-8 py-8"
              style={{
                background:
                  "linear-gradient(135deg, #059669 0%, #10B981 100%)",
              }}
            >
              <h2 className="text-sm font-bold text-emerald-100 uppercase tracking-wider mb-3">
                Your Estimated Savings Gap
              </h2>
              <div
                className="text-white text-5xl font-bold mb-3"
                style={{ fontFamily: "'DM Serif Display', serif" }}
              >
                <AnimatedNumber value={roundedTotal} />
              </div>
              <p className="text-emerald-100 text-sm mb-2">
                Healthcare practice owners who work with our team typically save
                $5,000–$15,000 or more per year through proactive tax planning.
                For larger practices, savings often scale well beyond that.
              </p>
              <p className="text-emerald-200 text-sm italic">
                {getIncomeMessage(income)}
              </p>
            </div>

            {/* CTA */}
            <div className="bg-white px-8 py-8 border-b border-indigo-100">
              <h2 className="text-sm font-bold text-indigo-900 uppercase tracking-wider mb-3">
                Your Next Step
              </h2>
              <p className="text-slate-800 font-semibold text-lg mb-1">
                Book your complimentary tax strategy call — a gift for Flychain
                members.
              </p>
              <p className="text-slate-500 text-sm mb-5">
                No prep required. No obligation. No judgment.
              </p>
              <a
                href={BOOKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block w-full text-center py-4 rounded-xl font-bold text-lg text-white transition-all duration-300 hover:shadow-lg hover:shadow-indigo-200 active:scale-[0.98]"
                style={{
                  background:
                    "linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)",
                }}
              >
                Book Your Strategy Call →
              </a>
            </div>

            {/* Deadlines */}
            <div className="bg-white px-8 py-6 border-b border-indigo-100">
              <h2 className="text-sm font-bold text-indigo-900 uppercase tracking-wider mb-4">
                Key Deadlines
              </h2>
              <div className="space-y-3">
                <div className="flex gap-4">
                  <span className="text-indigo-700 font-bold text-sm whitespace-nowrap">
                    March 15, 2026
                  </span>
                  <span className="text-slate-600 text-sm">
                    S-Corp and partnership tax filing deadline
                  </span>
                </div>
                <div className="flex gap-4">
                  <span className="text-indigo-700 font-bold text-sm whitespace-nowrap">
                    April 15, 2026
                  </span>
                  <span className="text-slate-600 text-sm">
                    Personal tax filing deadline
                  </span>
                </div>
              </div>
              <p className="text-slate-400 text-xs italic mt-3">
                Miss these dates? We'll file an extension so you're
                covered.
              </p>
            </div>
          </>
        )}

        {/* Disclaimer & Footer */}
        <div className="bg-white rounded-b-2xl px-8 py-5">
          <p className="text-slate-300 text-xs leading-relaxed mb-3">
            This calculator provides directional estimates only and does not
            constitute tax advice. Actual savings depend on your specific
            situation, entity structure, and compliance requirements. The IRS
            requires "reasonable compensation" for S-Corp owners — a tax advisor
            can help determine the right number for your practice.
          </p>
          <p className="text-slate-400 text-xs text-center">
            Flychain Taxes · Powered by Uprise
          </p>
        </div>
      </div>
    </div>
  );
}
