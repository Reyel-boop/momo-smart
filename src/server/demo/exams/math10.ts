/**
 * Mathematics 10 Reviewer and Exam: 50 items across the course units
 * (sequences and series, polynomials, circles, coordinate geometry,
 * permutations and combinations, probability, measures of position).
 */
import type { QuizItem } from "../grade10-quiz";
import { item } from "./common";

export const MATH10_EXAM: QuizItem[] = [
  // Arithmetic sequences and series
  item(
    "What is the next term of the arithmetic sequence 7, 11, 15, 19, …?",
    ["21", "22", "23", "24"],
    2,
    "The common difference is 4, so 19 + 4 = 23.",
  ),
  item(
    "What is the common difference of the sequence 20, 14, 8, 2, …?",
    ["−6", "6", "−4", "12"],
    0,
    "Each term is 6 less than the one before: 14 − 20 = −6.",
  ),
  item(
    "What is the 10th term of the arithmetic sequence 3, 8, 13, …?",
    ["45", "48", "50", "53"],
    1,
    "aₙ = a₁ + (n − 1)d = 3 + 9(5) = 48.",
  ),
  item(
    "In an arithmetic sequence, a₁ = 5 and a₈ = 26. What is the common difference?",
    ["2", "3", "4", "21"],
    1,
    "a₈ = a₁ + 7d, so 26 = 5 + 7d and d = 3.",
  ),
  item(
    "What is the sum of the first 20 positive integers?",
    ["200", "210", "220", "400"],
    1,
    "Sₙ = n(a₁ + aₙ)/2 = 20(1 + 20)/2 = 210.",
  ),
  item(
    "Find the arithmetic mean between 12 and 30.",
    ["18", "20", "21", "24"],
    2,
    "The arithmetic mean is (12 + 30)/2 = 21.",
  ),
  item(
    "How many terms are in the arithmetic sequence 4, 7, 10, …, 64?",
    ["20", "21", "22", "60"],
    1,
    "64 = 4 + (n − 1)3, so n − 1 = 20 and n = 21.",
  ),

  // Geometric sequences and series
  item(
    "What is the common ratio of the geometric sequence 3, 12, 48, 192, …?",
    ["3", "4", "9", "36"],
    1,
    "Each term is 4 times the one before: 12 ÷ 3 = 4.",
  ),
  item(
    "What is the 6th term of the geometric sequence 2, 6, 18, …?",
    ["162", "324", "486", "1458"],
    2,
    "aₙ = a₁rⁿ⁻¹ = 2(3⁵) = 2(243) = 486.",
  ),
  item(
    "What is the sum of the first 5 terms of 1, 2, 4, 8, …?",
    ["15", "16", "31", "32"],
    2,
    "Sₙ = a₁(rⁿ − 1)/(r − 1) = (2⁵ − 1)/1 = 31.",
  ),
  item(
    "What is the sum of the infinite geometric series 8 + 4 + 2 + 1 + …?",
    ["15", "16", "18", "It has no sum"],
    1,
    "S = a₁/(1 − r) = 8/(1 − ½) = 16. It has a sum because |r| < 1.",
  ),
  item(
    "Which sequence is geometric?",
    ["2, 4, 6, 8, …", "1, 4, 9, 16, …", "5, 10, 20, 40, …", "3, 5, 8, 12, …"],
    2,
    "5, 10, 20, 40 has a common ratio of 2.",
  ),
  item(
    "Find the geometric mean between 4 and 36.",
    ["12", "16", "18", "20"],
    0,
    "The geometric mean is √(4 × 36) = √144 = 12.",
  ),

  // Polynomials and division
  item(
    "What is the remainder when x³ − 2x² + 4 is divided by x − 2?",
    ["0", "2", "4", "8"],
    2,
    "Remainder Theorem: P(2) = 8 − 8 + 4 = 4.",
  ),
  item(
    "Which is a factor of x² − 5x + 6?",
    ["x + 2", "x − 3", "x + 3", "x − 6"],
    1,
    "x² − 5x + 6 = (x − 2)(x − 3).",
  ),
  item(
    "Divide (x² + 7x + 10) by (x + 2).",
    ["x + 5", "x + 3", "x − 5", "x + 8"],
    0,
    "x² + 7x + 10 = (x + 2)(x + 5).",
  ),
  item(
    "If P(x) = 2x³ − x + 3, what is P(−1)?",
    ["0", "2", "4", "6"],
    1,
    "P(−1) = 2(−1) − (−1) + 3 = −2 + 1 + 3 = 2.",
  ),
  item(
    "By the Factor Theorem, x − 1 is a factor of P(x) when…",
    ["P(0) = 1", "P(1) = 0", "P(−1) = 0", "P(1) = 1"],
    1,
    "x − c is a factor exactly when P(c) = 0.",
  ),
  item(
    "What is the degree of 4x⁵ − 3x² + x − 9?",
    ["2", "4", "5", "9"],
    2,
    "The degree is the highest exponent, 5.",
  ),

  // Polynomial equations and functions
  item(
    "What are the roots of x(x − 4)(x + 1) = 0?",
    ["0, 4, 1", "0, −4, 1", "0, 4, −1", "4, −1 only"],
    2,
    "Set each factor to zero: x = 0, x = 4, x = −1.",
  ),
  item(
    "How many roots does a polynomial equation of degree 4 have (counting multiplicity, real or not)?",
    ["2", "3", "4", "5"],
    2,
    "A degree-n polynomial equation has n roots.",
  ),
  item(
    "The graph of y = x³ − 4x crosses the x-axis at…",
    ["x = 0 only", "x = 0, 2, −2", "x = 4, −4", "x = 2, −2 only"],
    1,
    "x³ − 4x = x(x − 2)(x + 2), so the zeros are 0, 2 and −2.",
  ),
  item(
    "If the leading coefficient is positive and the degree is even, both ends of the graph…",
    ["go down", "go up", "go in opposite directions", "stay on the x-axis"],
    1,
    "Even degree, positive leading coefficient: both ends rise.",
  ),
  item(
    "Which is a polynomial function?",
    ["f(x) = 3/x", "f(x) = √x + 1", "f(x) = x⁴ − 2x + 7", "f(x) = 2ˣ"],
    2,
    "Only x⁴ − 2x + 7 has whole-number exponents on x.",
  ),

  // Circles
  item(
    "An inscribed angle intercepts an arc of 110°. What is the measure of the angle?",
    ["55°", "110°", "220°", "70°"],
    0,
    "An inscribed angle is half its intercepted arc: 110 ÷ 2 = 55°.",
  ),
  item(
    "A central angle measures 80°. What is the measure of its intercepted arc?",
    ["40°", "80°", "160°", "280°"],
    1,
    "A central angle equals its intercepted arc.",
  ),
  item(
    "What is the measure of an angle inscribed in a semicircle?",
    ["45°", "60°", "90°", "180°"],
    2,
    "It intercepts a 180° arc, so it measures 90°.",
  ),
  item(
    "A tangent line and the radius drawn to the point of tangency are…",
    ["parallel", "perpendicular", "equal in length", "the same line"],
    1,
    "A tangent is perpendicular to the radius at the point of tangency.",
  ),
  item(
    "Two chords intersect inside a circle. One is split into 4 and 6; the other into 3 and x. What is x?",
    ["6", "7", "8", "9"],
    2,
    "4 × 6 = 3 × x, so x = 8.",
  ),
  item(
    "What is the length of a 90° arc of a circle with radius 8 cm? (Use π)",
    ["2π cm", "4π cm", "8π cm", "16π cm"],
    1,
    "Arc length = (90/360)(2π)(8) = 4π cm.",
  ),
  item(
    "The equation of a circle with center (0, 0) and radius 5 is…",
    ["x² + y² = 5", "x² + y² = 25", "x + y = 25", "(x − 5)² + y² = 0"],
    1,
    "x² + y² = r² with r = 5 gives x² + y² = 25.",
  ),

  // Coordinate geometry
  item(
    "What is the distance between (1, 2) and (4, 6)?",
    ["3", "4", "5", "7"],
    2,
    "√((4 − 1)² + (6 − 2)²) = √(9 + 16) = 5.",
  ),
  item(
    "What is the midpoint of (−2, 4) and (6, 10)?",
    ["(2, 7)", "(4, 14)", "(4, 7)", "(2, 3)"],
    0,
    "((−2 + 6)/2, (4 + 10)/2) = (2, 7).",
  ),
  item(
    "What is the center and radius of (x − 3)² + (y + 1)² = 49?",
    ["(3, −1), r = 7", "(−3, 1), r = 7", "(3, −1), r = 49", "(3, 1), r = 7"],
    0,
    "(x − h)² + (y − k)² = r²: center (3, −1), radius √49 = 7.",
  ),
  item(
    "A triangle has vertices (0, 0), (6, 0) and (0, 8). What is its perimeter?",
    ["14", "20", "24", "48"],
    2,
    "The sides are 6, 8 and √(36 + 64) = 10, so 6 + 8 + 10 = 24.",
  ),

  // Permutations and combinations
  item(
    "What is 5! (5 factorial)?",
    ["20", "25", "60", "120"],
    3,
    "5! = 5 × 4 × 3 × 2 × 1 = 120.",
  ),
  item(
    "In how many ways can 4 students line up for a photo?",
    ["4", "16", "24", "256"],
    2,
    "4! = 24 arrangements.",
  ),
  item(
    "How many ways can a president and a vice president be chosen from 8 officers?",
    ["16", "28", "56", "64"],
    2,
    "Order matters: P(8, 2) = 8 × 7 = 56.",
  ),
  item(
    "How many ways can a committee of 3 be chosen from 7 people?",
    ["21", "35", "42", "210"],
    1,
    "Order does not matter: C(7, 3) = 7·6·5 / 3! = 35.",
  ),
  item(
    "How many distinct arrangements can be made from the letters of LEVEL?",
    ["20", "30", "60", "120"],
    1,
    "5! / (2! · 2!) = 120 / 4 = 30 (two L's and two E's).",
  ),
  item(
    "In how many ways can 5 people sit around a round table?",
    ["5", "24", "60", "120"],
    1,
    "Circular permutation: (n − 1)! = 4! = 24.",
  ),
  item(
    "Which situation is a combination (order does not matter)?",
    [
      "Assigning 1st, 2nd and 3rd prizes",
      "Forming a 4-digit PIN",
      "Choosing 5 songs for a playlist group",
      "Seating guests in numbered chairs",
    ],
    2,
    "Choosing a group of songs does not depend on order.",
  ),

  // Probability
  item(
    "A die is rolled once. What is the probability of getting a number greater than 4?",
    ["1/6", "1/3", "1/2", "2/3"],
    1,
    "5 or 6: 2 out of 6 = 1/3.",
  ),
  item(
    "A bag has 3 red and 5 blue marbles. One is drawn. What is P(red)?",
    ["3/5", "3/8", "5/8", "1/3"],
    1,
    "3 red out of 8 marbles = 3/8.",
  ),
  item(
    "Two coins are tossed. What is the probability of getting two heads?",
    ["1/2", "1/3", "1/4", "3/4"],
    2,
    "HH is 1 of 4 equally likely outcomes.",
  ),
  item(
    "If P(A) = 0.35, what is P(not A)?",
    ["0.35", "0.55", "0.65", "1.35"],
    2,
    "P(not A) = 1 − 0.35 = 0.65.",
  ),
  item(
    "Events A and B are mutually exclusive with P(A) = 0.2 and P(B) = 0.5. What is P(A or B)?",
    ["0.1", "0.3", "0.7", "1.0"],
    2,
    "Mutually exclusive: P(A or B) = P(A) + P(B) = 0.7.",
  ),

  // Measures of position
  item(
    "The data 4, 7, 9, 10, 12, 15, 18 is arranged in order. What is the median (Q₂)?",
    ["9", "10", "12", "10.7"],
    1,
    "The middle (4th) value of 7 values is 10.",
  ),
  item(
    "A student's score is at the 80th percentile. This means the score is…",
    [
      "80 out of 100",
      "higher than about 80% of the scores",
      "lower than 80% of the scores",
      "in the top 8 scores",
    ],
    1,
    "The 80th percentile is above about 80% of the data.",
  ),
  item(
    "Which measure of position divides a set of data into ten equal parts?",
    ["Quartile", "Decile", "Percentile", "Median"],
    1,
    "Deciles split data into 10 equal parts.",
  ),
];
