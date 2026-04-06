import { defineLesson } from "../builder.js";
import type { KnowledgeCentreSeedCourse } from "../types.js";

export const gcseMathsAqaCourse: KnowledgeCentreSeedCourse = {
  slug: "gcse-maths-aqa",
  title: "GCSE Maths AQA",
  summary:
    "A first-pass GCSE Maths AQA course covering the main strands of the specification with lesson-style blogs, worked examples, and short practice for revision.",
  subjectName: "Maths",
  levelMatchers: ["GCSE", "GCSE/Nats 3-5"],
  tags: ["GCSE Maths", "AQA", "Revision", "Worked Examples", "Exam Practice"],
  visibilityScope: "P",
  publicationStatus: "A",
  headerImageSlug: "gcse-maths-aqa-study-desk",
  sections: [
    { slug: "number", title: "Number", sortOrder: 1 },
    { slug: "algebra", title: "Algebra", sortOrder: 2 },
    {
      slug: "ratio-proportion-rates-of-change",
      title: "Ratio, proportion and rates of change",
      sortOrder: 3
    },
    { slug: "geometry-and-measures", title: "Geometry and measures", sortOrder: 4 },
    { slug: "probability", title: "Probability", sortOrder: 5 },
    { slug: "statistics", title: "Statistics", sortOrder: 6 }
  ],
  lessons: [
    defineLesson({
      slug: "number-prime-factors-and-standard-form",
      sectionSlug: "number",
      sortOrder: 1,
      title: "Prime factors, multiples and standard form",
      summary:
        "Revise factors, multiples, HCF, LCM and standard form so you can move confidently between calculator and non-calculator methods.",
      tags: ["Number", "Prime Factors", "HCF", "LCM", "Standard Form"],
      spec: {
        introduction: [
          "This lesson brings together some of the number skills that appear again and again in GCSE Maths. You need to spot factors and multiples quickly, use prime factor decomposition accurately, and read numbers written in standard form without hesitation.",
          "These ideas are useful on their own, but they also help with fractions, algebra, ratio and problem solving. A careful layout matters because one missed prime factor can change the whole answer."
        ],
        keyIdeas: [
          "A factor divides exactly into a number, while a multiple is found by multiplying.",
          "Prime factor decomposition writes a number as a product of prime numbers.",
          "The HCF uses common prime factors with the smallest powers; the LCM uses all prime factors with the greatest powers.",
          "Standard form is written as a number between 1 and 10 multiplied by a power of 10."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Finding the HCF and LCM",
            explanation: [
              "Find the HCF and LCM of 24 and 90. Write each number as a product of prime factors: 24 = 2 x 2 x 2 x 3 = 2^3 x 3 and 90 = 2 x 3 x 3 x 5 = 2 x 3^2 x 5.",
              "The HCF uses the common factors with the lowest powers, so HCF = 2 x 3 = 6. The LCM uses every factor needed to make both numbers, so LCM = 2^3 x 3^2 x 5 = 360."
            ]
          },
          {
            title: "Worked example 2: Writing numbers in standard form",
            explanation: [
              "Write 0.00072 in standard form. Move the decimal point 4 places to the right to make 7.2, so the power of 10 is negative: 7.2 x 10^-4.",
              "Write 6.3 x 10^5 as an ordinary number. Move the decimal point 5 places to the right: 630000."
            ]
          }
        ],
        examTip: [
          "When using prime factors, list them in order and include repeated factors. On calculator questions, keep powers of 10 separate until the end so you can see whether the answer should be very large or very small."
        ],
        practiceQuestions: [
          "Find the HCF and LCM of 18 and 84.",
          "Write 0.00391 in standard form.",
          "Write 4.8 x 10^4 as an ordinary number."
        ],
        answers: [
          "18 = 2 x 3^2 and 84 = 2^2 x 3 x 7, so HCF = 2 x 3 = 6 and LCM = 2^2 x 3^2 x 7 = 252.",
          "0.00391 = 3.91 x 10^-3.",
          "4.8 x 10^4 = 48000."
        ]
      }
    }),
    defineLesson({
      slug: "number-fractions-decimals-and-percentages",
      sectionSlug: "number",
      sortOrder: 2,
      title: "Fractions, decimals and percentages",
      summary:
        "Move fluently between fractions, decimals and percentages, and practise choosing the most efficient method for comparisons and calculations.",
      tags: ["Number", "Fractions", "Decimals", "Percentages"],
      spec: {
        introduction: [
          "Fractions, decimals and percentages are three ways of saying the same thing. GCSE questions often test whether you can switch between them and then decide which form makes the calculation easiest.",
          "The strongest answers are not just correct. They also show a sensible method, such as turning values into percentages before comparing discounts or turning decimals into fractions before working without a calculator."
        ],
        keyIdeas: [
          "To change a fraction to a decimal, divide the numerator by the denominator.",
          "To change a decimal to a percentage, multiply by 100.",
          "To change a percentage to a fraction, write it over 100 and simplify.",
          "Equivalent forms help you compare values quickly."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Converting between forms",
            explanation: [
              "Convert 3/8 into a decimal and a percentage. Divide 3 by 8 to get 0.375. Then multiply by 100 to get 37.5%.",
              "Convert 62% into a fraction. Write 62/100 and simplify by dividing top and bottom by 2 to get 31/50."
            ]
          },
          {
            title: "Worked example 2: Comparing discounts",
            explanation: [
              "Shop A offers 20% off a GBP45 jacket. Shop B reduces the same jacket by GBP8. Ten per cent of GBP45 is GBP4.50, so 20% is GBP9. Shop A is cheaper because GBP9 is a bigger discount than GBP8.",
              "This is quicker than finding both final prices, although doing so would also confirm the answer."
            ]
          }
        ],
        examTip: [
          "If a question asks which offer is better, convert both offers into the same form before you compare them. Mixing one percentage with one decimal often leads to avoidable mistakes."
        ],
        practiceQuestions: [
          "Write 7/20 as a decimal and as a percentage.",
          "Write 0.84 as a percentage and as a fraction in its simplest form.",
          "A bag costs GBP60. One shop offers 15% off. How much is the discount?"
        ],
        answers: [
          "7/20 = 0.35 = 35%.",
          "0.84 = 84% = 84/100 = 21/25.",
          "15% of GBP60 is 0.15 x 60 = GBP9."
        ]
      }
    }),
    defineLesson({
      slug: "algebra-simplifying-expressions-and-substitution",
      sectionSlug: "algebra",
      sortOrder: 1,
      title: "Simplifying expressions and substitution",
      summary:
        "Practise collecting like terms, expanding brackets and substituting values into expressions with careful use of powers and negatives.",
      tags: ["Algebra", "Simplifying", "Substitution", "Expressions"],
      spec: {
        introduction: [
          "Algebra becomes much easier when you can see its structure. This lesson focuses on collecting like terms, using brackets correctly and substituting values without losing signs.",
          "These skills appear in straight method questions and inside longer problems, so accuracy matters more than speed at first."
        ],
        keyIdeas: [
          "Like terms have the same letters raised to the same powers.",
          "Only the coefficients change when you collect like terms.",
          "When expanding a bracket, multiply every term inside the bracket.",
          "When substituting a negative number, use brackets to avoid sign errors."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Simplifying an expression",
            explanation: [
              "Simplify 4a + 3b - 2a + 5 - b. Collect the a terms: 4a - 2a = 2a. Collect the b terms: 3b - b = 2b. The constant is 5.",
              "The simplified expression is 2a + 2b + 5."
            ]
          },
          {
            title: "Worked example 2: Substitution with negatives",
            explanation: [
              "Find the value of 3x^2 - 2y when x = -4 and y = 5. Write 3(-4)^2 - 2(5). The square applies to the whole -4, so (-4)^2 = 16.",
              "Then 3 x 16 - 10 = 48 - 10 = 38."
            ]
          }
        ],
        examTip: [
          "A very common error is to square -4 and write -16. Using brackets around substituted negative values helps you see that (-4)^2 is positive 16."
        ],
        practiceQuestions: [
          "Simplify 7p - 3q + 4p + 2q - 6.",
          "Expand 5(x + 3).",
          "Work out 2a^2 + 3b when a = -3 and b = 4."
        ],
        answers: [
          "7p + 4p = 11p and -3q + 2q = -q, so the answer is 11p - q - 6.",
          "5(x + 3) = 5x + 15.",
          "2(-3)^2 + 3 x 4 = 2 x 9 + 12 = 30."
        ]
      }
    }),
    defineLesson({
      slug: "algebra-solving-linear-equations-and-sequences",
      sectionSlug: "algebra",
      sortOrder: 2,
      title: "Solving linear equations and sequences",
      summary:
        "Learn how to solve one-step and two-step linear equations and recognise arithmetic sequences using term-to-term and nth-term thinking.",
      tags: ["Algebra", "Equations", "Sequences", "Nth Term"],
      spec: {
        introduction: [
          "Linear equations and sequences test whether you can reverse operations logically. The best method is usually to undo addition and subtraction first, then multiplication and division.",
          "With sequences, GCSE questions often move from spotting the pattern to writing a rule for the nth term."
        ],
        keyIdeas: [
          "Keep equations balanced by doing the same thing to both sides.",
          "Undo operations in the reverse order to the way they were applied.",
          "An arithmetic sequence changes by the same amount each time.",
          "The nth term usually has the form an + b for a linear sequence."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Solving an equation",
            explanation: [
              "Solve 3x + 7 = 22. Subtract 7 from both sides to get 3x = 15. Divide both sides by 3 to get x = 5.",
              "A quick check helps: 3 x 5 + 7 = 15 + 7 = 22, so the solution is correct."
            ]
          },
          {
            title: "Worked example 2: Finding the nth term",
            explanation: [
              "Consider the sequence 5, 8, 11, 14, ... The difference is 3, so the nth term starts with 3n.",
              "The first term of 3n is 3, but the sequence starts at 5, which is 2 more. The nth term is 3n + 2."
            ]
          }
        ],
        examTip: [
          "When writing an nth term, test it with the first two terms. If n = 1 and n = 2 work correctly, you are much more likely to have the right rule."
        ],
        practiceQuestions: [
          "Solve 5x - 9 = 16.",
          "Solve 4y + 3 = 2y + 15.",
          "Find the nth term of 9, 13, 17, 21, ..."
        ],
        answers: [
          "Add 9 to both sides to get 5x = 25, so x = 5.",
          "Subtract 2y from both sides and subtract 3 from both sides: 2y = 12, so y = 6.",
          "The difference is 4, so start with 4n. When n = 1 this gives 4, so add 5. The nth term is 4n + 5."
        ]
      }
    }),
    defineLesson({
      slug: "ratio-scale-factors-and-best-buys",
      sectionSlug: "ratio-proportion-rates-of-change",
      sortOrder: 1,
      title: "Ratio, scale factors and best buys",
      summary:
        "Use ratio notation confidently, divide amounts in a given ratio and compare prices using unit costs and scale thinking.",
      tags: ["Ratio", "Scale Factor", "Best Buy", "Proportion"],
      spec: {
        introduction: [
          "Ratio questions are about comparison. Sometimes you compare two parts, sometimes a part and a whole, and sometimes two measures that scale together.",
          "Best-buy questions are ratio in disguise because you are comparing price per unit rather than total price."
        ],
        keyIdeas: [
          "Simplify a ratio by dividing both parts by the highest common factor.",
          "To share in a ratio, add the parts to find the total number of equal shares.",
          "A scale factor tells you how much bigger or smaller a shape or drawing is.",
          "For best buys, compare the price per item, per gram or per litre."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Sharing in a ratio",
            explanation: [
              "Divide GBP84 in the ratio 3:4. The total number of parts is 7, so one part is GBP84 / 7 = GBP12.",
              "The first amount is 3 x GBP12 = GBP36 and the second amount is 4 x GBP12 = GBP48."
            ]
          },
          {
            title: "Worked example 2: Choosing the best buy",
            explanation: [
              "Packet A costs GBP2.40 for 300 g. Packet B costs GBP3.50 for 500 g. Packet A costs GBP2.40 / 300 = GBP0.008 per gram. Packet B costs GBP3.50 / 500 = GBP0.007 per gram.",
              "Packet B is the better buy because it costs less per gram."
            ]
          }
        ],
        examTip: [
          "On best-buy questions, write a unit clearly, such as pence per gram. A correct numerical value with no unit makes it harder to compare and explain."
        ],
        practiceQuestions: [
          "Simplify the ratio 18:24.",
          "Share GBP72 in the ratio 5:3.",
          "A 1.5 kg bag costs GBP4.20. What is the cost per kg?"
        ],
        answers: [
          "18:24 simplifies to 3:4.",
          "There are 8 parts, so one part is GBP9. The shares are GBP45 and GBP27.",
          "GBP4.20 / 1.5 = GBP2.80 per kg."
        ]
      }
    }),
    defineLesson({
      slug: "direct-and-inverse-proportion",
      sectionSlug: "ratio-proportion-rates-of-change",
      sortOrder: 2,
      title: "Direct and inverse proportion",
      summary:
        "Understand when quantities grow together, when one goes up as the other goes down, and how to build equations from proportional relationships.",
      tags: ["Proportion", "Direct Proportion", "Inverse Proportion"],
      spec: {
        introduction: [
          "Proportion questions are about linked quantities. If one variable is directly proportional to another, doubling one doubles the other. If they are inversely proportional, doubling one halves the other.",
          "The skill is not only spotting the type of proportion. You also need to form the equation and use it accurately."
        ],
        keyIdeas: [
          "Direct proportion can be written as y = kx, where k is the constant of proportionality.",
          "Inverse proportion can be written as y = k/x.",
          "You find k by substituting a known pair of values.",
          "Always check whether the relationship makes sense in context."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Direct proportion",
            explanation: [
              "Suppose y is directly proportional to x and y = 18 when x = 6. Since y = kx, substitute the values to get 18 = 6k, so k = 3.",
              "The equation is y = 3x. When x = 11, y = 33."
            ]
          },
          {
            title: "Worked example 2: Inverse proportion",
            explanation: [
              "Suppose y is inversely proportional to x and y = 12 when x = 5. Since y = k/x, multiply both sides by x to get k = xy = 60.",
              "The equation is y = 60/x. When x = 15, y = 60/15 = 4."
            ]
          }
        ],
        examTip: [
          "A table can help you spot the relationship. If y/x stays constant, it is direct proportion. If x multiplied by y stays constant, it is inverse proportion."
        ],
        practiceQuestions: [
          "y is directly proportional to x. If y = 28 when x = 7, find y when x = 9.",
          "z is inversely proportional to t. If z = 16 when t = 3, find z when t = 12.",
          "Write an equation for a directly proportional relationship with constant 4.5."
        ],
        answers: [
          "k = 28 / 7 = 4, so y = 4x and y = 36 when x = 9.",
          "k = 16 x 3 = 48, so z = 48 / t and z = 4 when t = 12.",
          "The equation is y = 4.5x."
        ]
      }
    }),
    defineLesson({
      slug: "geometry-angles-polygons-and-parallel-lines",
      sectionSlug: "geometry-and-measures",
      sortOrder: 1,
      title: "Angles, polygons and parallel lines",
      summary:
        "Revise angle facts for lines, triangles and polygons, and apply parallel-line rules carefully in multi-step diagrams.",
      tags: ["Geometry", "Angles", "Polygons", "Parallel Lines"],
      spec: {
        introduction: [
          "Angle questions reward clear reasoning. You need a secure set of facts and the confidence to state why each step is true.",
          "When diagrams contain parallel lines, triangles and polygons together, it helps to label known facts before calculating anything."
        ],
        keyIdeas: [
          "Angles on a straight line add to 180 degrees.",
          "Angles around a point add to 360 degrees.",
          "The angles in a triangle add to 180 degrees.",
          "Corresponding and alternate angles are equal in parallel lines.",
          "Interior angles of an n-sided polygon add to (n - 2) x 180 degrees."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Interior angle of a regular polygon",
            explanation: [
              "Find the interior angle of a regular octagon. The sum of the interior angles is (8 - 2) x 180 = 1080 degrees.",
              "A regular octagon has 8 equal angles, so each interior angle is 1080 / 8 = 135 degrees."
            ]
          },
          {
            title: "Worked example 2: Parallel-line angle reasoning",
            explanation: [
              "Suppose one angle on parallel lines is 58 degrees. The corresponding angle is also 58 degrees. If that angle sits on a straight line with x, then x = 180 - 58 = 122 degrees.",
              "The method matters: quote the corresponding-angle fact first, then the straight-line fact."
            ]
          }
        ],
        examTip: [
          "Write short reasons such as 'alternate angles' or 'angles in a triangle'. Examiners often award method marks for the correct reason even if the final arithmetic goes wrong."
        ],
        practiceQuestions: [
          "Find the sum of the interior angles of a decagon.",
          "A regular polygon has exterior angle 30 degrees. How many sides does it have?",
          "An angle on parallel lines is 73 degrees. Find the supplementary angle on the straight line."
        ],
        answers: [
          "A decagon has (10 - 2) x 180 = 1440 degrees.",
          "Exterior angles of a regular polygon total 360 degrees, so the number of sides is 360 / 30 = 12.",
          "The supplementary angle is 180 - 73 = 107 degrees."
        ]
      }
    }),
    defineLesson({
      slug: "geometry-perimeter-area-volume-and-unit-conversion",
      sectionSlug: "geometry-and-measures",
      sortOrder: 2,
      title: "Perimeter, area, volume and unit conversion",
      summary:
        "Choose the right measure, use the correct formula and convert units carefully when solving geometry and measure problems.",
      tags: ["Geometry", "Measures", "Area", "Volume", "Units"],
      spec: {
        introduction: [
          "Perimeter, area and volume are easy to confuse because they all measure size in some way. The key is to connect each one to a picture: length around, space covered, and space filled.",
          "Unit conversion is often the hidden difficulty. Many incorrect answers happen because centimetres and metres, or cubic and square units, have been mixed."
        ],
        keyIdeas: [
          "Perimeter measures the total distance around a shape.",
          "Area measures the space inside a 2D shape and uses square units.",
          "Volume measures the space inside a 3D object and uses cubic units.",
          "Convert units before substituting into a formula unless the question says otherwise."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Area of a trapezium",
            explanation: [
              "Find the area of a trapezium with parallel sides 8 cm and 14 cm, and height 6 cm. Use area = 1/2 x (a + b) x h.",
              "Area = 1/2 x (8 + 14) x 6 = 1/2 x 22 x 6 = 66 cm^2."
            ]
          },
          {
            title: "Worked example 2: Volume with unit conversion",
            explanation: [
              "A cuboid measures 0.5 m by 40 cm by 20 cm. Convert to one unit first. In centimetres, the dimensions are 50 cm, 40 cm and 20 cm.",
              "Volume = 50 x 40 x 20 = 40000 cm^3."
            ]
          }
        ],
        examTip: [
          "Square units and cubic units do not convert in the same way as ordinary length. For example, 1 m = 100 cm, but 1 m^2 = 10000 cm^2."
        ],
        practiceQuestions: [
          "Find the area of a triangle with base 12 cm and height 9 cm.",
          "Find the circumference of a circle with radius 7 cm. Give your answer in terms of pi.",
          "A tank measures 2 m by 1.5 m by 0.8 m. Find its volume in m^3."
        ],
        answers: [
          "Area = 1/2 x 12 x 9 = 54 cm^2.",
          "Circumference = 2pi r = 14pi cm.",
          "Volume = 2 x 1.5 x 0.8 = 2.4 m^3."
        ]
      }
    }),
    defineLesson({
      slug: "probability-scales-and-relative-frequency",
      sectionSlug: "probability",
      sortOrder: 1,
      title: "Probability scales and relative frequency",
      summary:
        "Use the language of likelihood accurately, calculate probabilities on a scale from 0 to 1, and interpret relative frequency from experiments.",
      tags: ["Probability", "Relative Frequency", "Likelihood"],
      spec: {
        introduction: [
          "Probability describes how likely an event is. GCSE questions mix formal probability with experimental results, so you need to move between exact values and sensible estimates.",
          "Relative frequency becomes more reliable as the number of trials increases, but it is still an estimate rather than a guarantee."
        ],
        keyIdeas: [
          "Probability ranges from 0 for impossible to 1 for certain.",
          "Probabilities can be written as fractions, decimals or percentages.",
          "Relative frequency = number of successes divided by total number of trials.",
          "Experimental probability may differ from theoretical probability, especially in small samples."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Using the probability scale",
            explanation: [
              "The probability of rain tomorrow is 0.35. As a percentage, that is 35%. The event is more likely than 0.2 but less likely than 0.5, so it is possible but not likely.",
              "Reading the number in context helps you describe it sensibly rather than just converting the form."
            ]
          },
          {
            title: "Worked example 2: Relative frequency",
            explanation: [
              "A biased spinner lands on red 47 times in 80 spins. The relative frequency of red is 47/80 = 0.5875.",
              "You could use 0.588 or 58.75% as an estimate of the probability of red on the next spin."
            ]
          }
        ],
        examTip: [
          "If the question asks for an estimate from an experiment, do not change it into the theoretical probability unless the question gives a reason to do so."
        ],
        practiceQuestions: [
          "Write a probability of 0.12 as a percentage.",
          "A dice experiment gives 33 sixes in 180 throws. Estimate the probability of a six.",
          "What is the probability of an impossible event?"
        ],
        answers: [
          "0.12 = 12%.",
          "33/180 = 11/60, which is about 0.183 or 18.3%.",
          "The probability of an impossible event is 0."
        ]
      }
    }),
    defineLesson({
      slug: "probability-listing-outcomes-and-tree-diagrams",
      sectionSlug: "probability",
      sortOrder: 2,
      title: "Listing outcomes and tree diagrams",
      summary:
        "Organise sample spaces carefully and use tree diagrams to work out combined probabilities for consecutive events.",
      tags: ["Probability", "Tree Diagrams", "Sample Space"],
      spec: {
        introduction: [
          "Tree diagrams and sample spaces help you organise possibilities so that none are missed or counted twice. They are especially useful when there are several stages in a problem.",
          "The key skill is to label branches clearly and then multiply along branches and add across branches when needed."
        ],
        keyIdeas: [
          "A sample space lists all possible outcomes.",
          "In a tree diagram, probabilities on branches from the same point add to 1.",
          "Multiply along branches for combined events.",
          "Add final branch probabilities when more than one outcome satisfies the event."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Two coins",
            explanation: [
              "Two fair coins are tossed. The sample space is HH, HT, TH, TT. There are 4 equally likely outcomes.",
              "The probability of exactly one head is 2/4 = 1/2 because HT and TH both work."
            ]
          },
          {
            title: "Worked example 2: Tree diagram without replacement",
            explanation: [
              "A bag has 3 red and 2 blue counters. Two counters are taken without replacement. The probability of red then blue is 3/5 x 2/4 = 6/20 = 3/10.",
              "Without replacement means the second branch changes because one counter has already been removed."
            ]
          }
        ],
        examTip: [
          "When the question says 'without replacement', update the total number of items and the number of favourable items on the second branch. That change is where many GCSE errors happen."
        ],
        practiceQuestions: [
          "List the sample space for spinning a 1, 2 or 3 and tossing a coin.",
          "Two fair coins are tossed. What is the probability of at least one tail?",
          "A bag has 4 green and 1 yellow counter. One counter is picked, replaced, then picked again. What is the probability of two yellows?"
        ],
        answers: [
          "The outcomes are 1H, 1T, 2H, 2T, 3H and 3T.",
          "At least one tail means HT, TH or TT, so the probability is 3/4.",
          "With replacement the events stay the same, so the probability is 1/5 x 1/5 = 1/25."
        ]
      }
    }),
    defineLesson({
      slug: "statistics-averages-and-range",
      sectionSlug: "statistics",
      sortOrder: 1,
      title: "Averages and range",
      summary:
        "Compare mean, median, mode and range, and decide which average gives the clearest summary for a set of data.",
      tags: ["Statistics", "Mean", "Median", "Mode", "Range"],
      spec: {
        introduction: [
          "Statistics questions often begin with averages because they are quick ways to summarise data. The challenge is choosing the right average and noticing when an outlier changes the picture.",
          "GCSE questions also test whether you can calculate an average from raw values, tables or frequency data."
        ],
        keyIdeas: [
          "Mean = total divided by number of values.",
          "Median is the middle value when the data is in order.",
          "Mode is the most common value.",
          "Range = highest value - lowest value.",
          "Outliers affect the mean more than the median."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Choosing an average",
            explanation: [
              "Consider the data 6, 7, 7, 8, 42. The mean is 70/5 = 14, but this is pulled up by the outlier 42. The median is 7, which gives a better sense of a typical value.",
              "The range is 42 - 6 = 36, which shows the data is spread out."
            ]
          },
          {
            title: "Worked example 2: Mean from a frequency table",
            explanation: [
              "If scores 2, 3 and 5 have frequencies 4, 3 and 1, the total score is 2 x 4 + 3 x 3 + 5 x 1 = 22.",
              "The total frequency is 8, so the mean is 22/8 = 2.75."
            ]
          }
        ],
        examTip: [
          "For a frequency table, do not add the values and frequencies separately. Multiply each value by its frequency first, then divide by the total frequency."
        ],
        practiceQuestions: [
          "Find the mean of 4, 7, 9, 10 and 15.",
          "Find the median and mode of 3, 4, 4, 6, 8, 8, 8, 10.",
          "Find the range of 11, 14, 19 and 26."
        ],
        answers: [
          "The total is 45, so the mean is 45/5 = 9.",
          "The median is the average of the 4th and 5th values: (6 + 8) / 2 = 7. The mode is 8.",
          "The range is 26 - 11 = 15."
        ]
      }
    }),
    defineLesson({
      slug: "statistics-charts-scatter-graphs-and-line-of-best-fit",
      sectionSlug: "statistics",
      sortOrder: 2,
      title: "Charts, scatter graphs and line of best fit",
      summary:
        "Interpret statistical diagrams, comment on correlation and use a line of best fit to estimate values sensibly.",
      tags: ["Statistics", "Scatter Graphs", "Correlation", "Charts"],
      spec: {
        introduction: [
          "Statistical diagrams are meant to communicate patterns, not just numbers. In GCSE Maths you are expected to read scales carefully, compare groups and describe trends in words.",
          "Scatter graphs are particularly important because they test whether you can describe correlation and then use a line of best fit for an estimate."
        ],
        keyIdeas: [
          "Choose the right chart for the type of data and read the scale carefully.",
          "Positive correlation means both variables tend to increase together.",
          "Negative correlation means one variable tends to decrease as the other increases.",
          "No correlation means there is no clear pattern.",
          "A line of best fit gives an estimate, not an exact value."
        ],
        workedExamples: [
          {
            title: "Worked example 1: Describing correlation",
            explanation: [
              "A scatter graph comparing revision time and test score rises from left to right. That suggests positive correlation: students who revise more often tend to score higher.",
              "This does not prove that revision time is the only cause, but it does show a clear relationship in the data."
            ]
          },
          {
            title: "Worked example 2: Using a line of best fit",
            explanation: [
              "Suppose a line of best fit suggests that 6 hours of revision corresponds to a score of about 68 marks. This is an estimate read from the line, not one exact student's score.",
              "If 6 hours is inside the range of the data, the estimate is interpolation and is usually more reliable than extending the line beyond the data."
            ]
          }
        ],
        examTip: [
          "If you are reading from a line of best fit, say 'estimate'. If the x-value is outside the data shown, mention that the answer is less reliable because it is extrapolation."
        ],
        practiceQuestions: [
          "What type of correlation is shown if points slope downwards from left to right?",
          "Why is interpolation usually more reliable than extrapolation?",
          "A bar chart scale goes up in 5s. The top of a bar sits halfway between 20 and 25. What value does it represent?"
        ],
        answers: [
          "That pattern shows negative correlation.",
          "Interpolation stays within the range of observed data, so it is based on evidence rather than extending the pattern beyond what was measured.",
          "Halfway between 20 and 25 is 22.5."
        ]
      }
    })
  ]
};
