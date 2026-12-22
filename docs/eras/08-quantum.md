# Era 8: Quantum (2040s)

Qubits: superposition, entanglement and Grover search. Cycles can pay a thousand times over, and Qubits pay for the
gates that make them count more.

## At a glance

- **Opened by:** `v7.0.0`, at 75,000 lifetime Commits.
- **Release:** `v8.0.0` opens Era 9.
- **RAM:** 92 PB.
- **Languages:** QASM (native), Q#.
- **Currency:** `qubits`, reset at each Refactoring.
- **Anomaly:** none of its own.
- **Critical:** `decoherence`.

## Look

Violet and magenta neon (`#0b0420`, `#e879f9`) over a geometric grid, with a Qubit counter. A superposed cycle flashes
the screen.

## Mechanic

**Qubits and superposition.** Each cycle has a small chance to be superposed and pay a thousand times over.
Entanglement produces Qubits, which pay for a qubit gate and for Grover search: the produce-then-spend pattern of
Era 5's stars.

## Instructions

| id | Signature | What it does |
| :--- | :--- | :--- |
| `quantum_sup` | `superposition()` | A chance per level that a cycle pays a thousand times over. |
| `entangle` | `entangle()` | +1 Qubit a second per level. Needs `superposition()`. |
| `qubit_gate` | `qubitGate([niv])` | One more superposed state: each cycle counts once more. Paid in Qubits. |
| `grover` | `grover([niv])` | Superposed cycles pay more per level. Paid in Qubits. Needs `entangle()`. |

## Story

In superposition the script sees every version of itself, and prev sees another branch a few versions behind, played by
someone who plays like them. See [lore.md](../lore.md#8-quantum).
