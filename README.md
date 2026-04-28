# Calculator Pro — Big Integer Engine

A browser-based calculator that automatically selects the optimal
algorithm based on the size of the input numbers.

---

## Project Structure

```
calculator-pro/
├── index.html          ← Main HTML (open this in any browser)
├── css/
│   └── style.css       ← All styles & theming
├── js/
│   ├── algorithms.js   ← All big-integer algorithm implementations
│   └── ui.js           ← UI logic, event handling, history
└── README.md
```

---

## How to Run

Just open `index.html` in any modern browser (Chrome, Firefox, Edge, Safari).
No server, no build step, no dependencies to install.

---

## Algorithm Selection Table

| Input Size (digits) | Operation       | Algorithm              | Complexity       |
|---------------------|-----------------|------------------------|------------------|
| < 64                | Multiply        | Native JS BigInt       | O(n²)            |
| 64 – 500            | Multiply        | Karatsuba              | O(n^1.585)       |
| 500 – 5000          | Multiply        | Toom-Cook 3-way        | O(n^1.465)       |
| 5000+               | Multiply        | FFT / NTT              | O(n log n)       |
| Any                 | Add / Subtract  | Linear Scan            | O(n)             |
| Any                 | GCD             | Binary GCD (Stein's)   | O(n²) bit ops    |
| Any                 | Power           | Fast Binary Exp.       | O(log n × M(n)) |
| Large               | Division        | Newton-Raphson / BZ    | O(M(n))          |

---

## Algorithms Implemented

### Karatsuba Multiplication (`js/algorithms.js`)
- Splits each n-digit number into two halves
- Performs only **3 sub-multiplications** instead of 4 (naive)
- Reduces complexity from O(n²) → O(n^1.585)

### Toom-Cook 3-way Multiplication (`js/algorithms.js`)
- Splits each number into **3 parts**
- Evaluates at 5 points: 0, +1, −1, −2, ∞
- Performs only **5 sub-multiplications**
- Reduces complexity to O(n^1.465)

### FFT / NTT Multiplication (`js/algorithms.js`)
- Uses **Number Theoretic Transform** (NTT) over prime field 998244353
- Converts multiplication into O(n log n) convolution
- Exact integer arithmetic — no floating-point errors
- Best for 5000+ digit numbers

### Binary GCD — Stein's Algorithm (`js/algorithms.js`)
- Avoids division entirely
- Uses only subtraction and **bit shifts**
- Much faster than Euclidean for large integers

### Fast Binary Exponentiation (`js/algorithms.js`)
- Square-and-multiply: only O(log exponent) multiplications
- Internally uses smart multiply dispatcher
- Safety limit: 10,000 digit results

---

## Features

- **Auto algorithm switching** — badge updates live as you type
- **Algorithm map** — visual indicator of which algorithm is active
- **Quick Generate** — random numbers from 10 to 10,000 digits
- **Performance stats** — timing, digit count, perf bar
- **Calculation history** — last 20 calculations, click to reload
- **Copy result** — copies full untruncated result to clipboard
- **Keyboard shortcut** — Ctrl+Enter (or Cmd+Enter) to calculate

---

## Browser Requirements

Requires a modern browser with **BigInt support**:
- Chrome 67+
- Firefox 68+
- Safari 14+
- Edge 79+

---

## License

MIT — free to use and modify.
