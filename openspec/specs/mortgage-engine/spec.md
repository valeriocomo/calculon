# mortgage-engine Specification

## Purpose

Computes a fixed-rate mortgage with the French amortization method (constant payment), as used by Italian lenders: from the loan terms it returns the payment, the totals and the full amortization schedule, with no state and no side effects.

## Requirements

### Requirement: Engine input and output
The engine SHALL take an amount in EUR, a nominal annual rate (TAN) in percent, a number of payments and a frequency (`monthly` or `semiannual`). It SHALL return the payment amount, the total interest, the total repaid (montante) and the amortization schedule, with every amount in EUR rounded to the cent.

#### Scenario: Result shape
- **GIVEN** amount 100,000, rate 3, 240 payments, frequency `monthly`
- **WHEN** the engine is run
- **THEN** it returns a payment amount, a total interest, a total repaid and a schedule of 240 rows

### Requirement: Stateless and deterministic
The engine SHALL be a pure computation: the same input SHALL always produce an equal result, it SHALL NOT keep state between runs, and it SHALL NOT read the clock, random values, storage, the network or any browser or server API.

#### Scenario: Repeated runs
- **GIVEN** amount 100,000, rate 3, 240 payments, frequency `monthly`
- **WHEN** the engine is run twice, with a different input run in between
- **THEN** the two results for the same input are deeply equal

### Requirement: Proportional periodic rate
The periodic rate SHALL be the nominal annual rate divided by the number of payments per year: TAN / 12 for `monthly` and TAN / 2 for `semiannual`.

#### Scenario: Monthly rate
- **GIVEN** amount 100,000, rate 3, 240 payments, frequency `monthly`
- **WHEN** the engine is run
- **THEN** the interest of the first row is 250.00 (100,000 x 0.25 %)

#### Scenario: Semiannual rate
- **GIVEN** amount 100,000, rate 3, 40 payments, frequency `semiannual`
- **WHEN** the engine is run
- **THEN** the interest of the first row is 1,500.00 (100,000 x 1.5 %)

### Requirement: French amortization payment
For a rate above 0, the payment amount SHALL be `P x i / (1 - (1 + i)^-n)` rounded to the cent, where `P` is the amount, `i` the periodic rate and `n` the number of payments. Every row except the last SHALL have that payment.

#### Scenario: Monthly reference value
- **GIVEN** amount 100,000, rate 3, 240 payments, frequency `monthly`
- **WHEN** the engine is run
- **THEN** the payment amount is 554.60, the total interest is 33,103.24 and the total repaid is 133,103.24

#### Scenario: Semiannual reference value
- **GIVEN** amount 100,000, rate 3, 40 payments, frequency `semiannual`
- **WHEN** the engine is run
- **THEN** the payment amount is 3,342.71, the total interest is 33,708.38 and the total repaid is 133,708.38

#### Scenario: Single payment
- **GIVEN** amount 1,000, rate 30, 1 payment, frequency `monthly`
- **WHEN** the engine is run
- **THEN** the schedule has one row with payment 1,025.00, principal 1,000.00, interest 25.00 and remaining balance 0.00

### Requirement: Zero rate
When the rate is 0, the payment amount SHALL be the amount divided by the number of payments, rounded to the cent, and every row SHALL have interest 0.00.

#### Scenario: Amount split into equal payments
- **GIVEN** amount 1,000, rate 0, 3 payments, frequency `monthly`
- **WHEN** the engine is run
- **THEN** the payment amount is 333.33 and the total interest is 0.00
- **AND** the rows have payments 333.33, 333.33 and 333.34, and the total repaid is 1,000.00

### Requirement: Amortization schedule rows
The schedule SHALL have one row per payment, numbered from 1. Each row SHALL hold the payment, the principal part, the interest part and the remaining balance after the payment. The interest part SHALL be the previous remaining balance times the periodic rate, rounded to the cent, and the principal part SHALL be the payment minus the interest part.

#### Scenario: First monthly row
- **GIVEN** amount 100,000, rate 3, 240 payments, frequency `monthly`
- **WHEN** the engine is run
- **THEN** row 1 has payment 554.60, principal 304.60, interest 250.00 and remaining balance 99,695.40

#### Scenario: Row parts add up
- **GIVEN** any valid input
- **WHEN** the engine is run
- **THEN** in every row the principal plus the interest equals the payment, to the cent

### Requirement: Last payment settles the debt
The last row SHALL repay the whole remaining balance: its principal part SHALL equal the previous remaining balance and its payment SHALL be that principal plus its interest, so the final remaining balance is exactly 0.00 and the principal parts add up to the amount.

#### Scenario: Monthly last row
- **GIVEN** amount 100,000, rate 3, 240 payments, frequency `monthly`
- **WHEN** the engine is run
- **THEN** row 240 has payment 553.84, principal 552.46, interest 1.38 and remaining balance 0.00

#### Scenario: Semiannual last row
- **GIVEN** amount 100,000, rate 3, 40 payments, frequency `semiannual`
- **WHEN** the engine is run
- **THEN** row 40 has payment 3,342.69, principal 3,293.29, interest 49.40 and remaining balance 0.00

#### Scenario: Principal adds up to the amount
- **GIVEN** any valid input
- **WHEN** the engine is run
- **THEN** the sum of the principal parts equals the amount, to the cent

### Requirement: Totals
The total interest SHALL be the sum of the interest parts of all rows, and the total repaid (montante) SHALL be the sum of all payments, which equals the amount plus the total interest.

#### Scenario: Totals match the schedule
- **GIVEN** any valid input
- **WHEN** the engine is run
- **THEN** the total interest equals the sum of the row interests and the total repaid equals the sum of the row payments and the amount plus the total interest

### Requirement: Accurate at the input limits
The engine SHALL produce cent-exact results without floating-point drift for every input in the accepted ranges, up to 10,000,000 EUR, 30 % and 480 payments.

#### Scenario: Largest input
- **GIVEN** amount 10,000,000, rate 30, 480 payments, frequency `monthly`
- **WHEN** the engine is run
- **THEN** the payment amount is 250,001.78, the total interest is 110,004,302.44 and the last remaining balance is 0.00
