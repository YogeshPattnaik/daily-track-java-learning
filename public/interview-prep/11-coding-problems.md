# Coding Problems – Java Interview

---

## Problem 1: String Compression

**Input:** `AAABBBCCDDBBCCD`
**Output:** `A3B3C2D2B2C2D1`

```java
public class StringCompression {

    public static String compress(String input) {
        if (input == null || input.isEmpty()) return input;

        StringBuilder result = new StringBuilder();
        int i = 0;

        while (i < input.length()) {
            char current = input.charAt(i);
            int count = 1;

            // Count consecutive identical characters
            while (i + count < input.length() && input.charAt(i + count) == current) {
                count++;
            }

            result.append(current).append(count);
            i += count;
        }

        return result.toString();
    }

    public static void main(String[] args) {
        System.out.println(compress("AAABBBCCDDBBCCD"));
        // Output: A3B3C2D2B2C2D1

        System.out.println(compress("ABCDE"));
        // Output: A1B1C1D1E1

        System.out.println(compress("AAAA"));
        // Output: A4
    }
}
```

**Explanation:**
- Start at index `i=0`, character `A`
- Count consecutive `A`s → 3
- Append `A3` to result, advance `i` by 3
- Now `i=3`, character `B`
- Count consecutive `B`s → 3
- Append `B3`, advance by 3
- Continue until end of string

**Time:** O(n)
**Space:** O(n) for output string

---

## Problem 2: String Immutability Output

```java
String s1 = "Java";
String s2 = s1;
s1.concat(" Dev");
System.out.println(s2);
```

### Answer: `Java`

### Explanation

```
String Pool / Heap:
┌──────────────────────────────────────────────────────┐
│   String Pool                                        │
│   "Java"  ←──── s1, s2 (both point to same object) │
│   " Dev"                                            │
└──────────────────────────────────────────────────────┘

Step 1: String s1 = "Java";
        s1 → "Java" (string pool)

Step 2: String s2 = s1;
        s2 → "Java" (SAME reference as s1)

Step 3: s1.concat(" Dev");
        concat() creates a NEW String object "Java Dev"
        BUT the return value is DISCARDED (nobody stores it!)
        s1 still points to "Java"
        s2 still points to "Java"

Step 4: System.out.println(s2);
        Prints: Java
```

**Key insight:** `String` is **immutable**. `concat()` (and all String methods like `replace`, `toUpperCase`, `trim`) create a **new** String object. The original string is never modified. If the return value is not stored, the new string is lost.

**Correct usage would be:**
```java
String s1 = "Java";
s1 = s1.concat(" Dev");  // store the return value!
System.out.println(s1);  // Java Dev
```

---

## Problem 3: HashMap Null Handling

```java
Map<String, String> map = new HashMap<>();
map.put(null, "A");
map.put(null, "B");
System.out.println(map.size());
```

### Answer: `1`

### Explanation

```java
// HashMap allows exactly ONE null key
// Second put(null, "B") OVERWRITES the first put(null, "A")
// → map = {null → "B"}
// → size = 1

System.out.println(map.get(null)); // "B"
System.out.println(map.size());    // 1

// Internally: null key is always stored at index 0 (bucket 0)
// hash(null) = 0
```

### What about Hashtable?

```java
Hashtable<String, String> table = new Hashtable<>();
table.put(null, "A");  // throws NullPointerException!
// Hashtable does NOT allow null keys OR null values
// It's also synchronized (thread-safe but slow)
// Replaced by ConcurrentHashMap in modern code
```

### What about TreeMap?

```java
TreeMap<String, String> treeMap = new TreeMap<>();
treeMap.put(null, "A");  // throws NullPointerException!
// TreeMap does NOT allow null keys
// Reason: TreeMap needs to COMPARE keys (calls compareTo/Comparator)
//         null cannot be compared → NullPointerException

// TreeMap allows null VALUES:
TreeMap<String, String> treeMap2 = new TreeMap<>();
treeMap2.put("A", null);  // OK! null value is allowed
```

### Summary Table

| Map Type | Null Key | Null Value | Sorted | Thread-Safe |
|---|---|---|---|---|
| `HashMap` | 1 allowed | Multiple allowed | No | No |
| `Hashtable` | Not allowed | Not allowed | No | Yes (sync) |
| `TreeMap` | Not allowed | Allowed | Yes (natural/Comparator) | No |
| `LinkedHashMap` | 1 allowed | Multiple allowed | Insertion order | No |
| `ConcurrentHashMap` | Not allowed | Not allowed | No | Yes (CAS) |

---

## Problem 4: Method Overloading Ambiguity

```java
void test(int a, long b) {}
void test(long a, int b) {}

test(10, 10);
```

### Answer: **Compilation Error** – "Ambiguous method call"

### Explanation

```
test(10, 10) is called with two int literals.

Possible matches:
1. test(int a, long b):   promote second int → long  ✓
2. test(long a, int b):   promote first  int → long  ✓

Both are equally valid widening conversions.
Java compiler cannot determine which to call → COMPILE ERROR!

// Fix option 1: use explicit cast
test(10, 10L);   // calls test(int, long)
test(10L, 10);   // calls test(long, int)

// Fix option 2: remove one overload

// Widening hierarchy (Java auto-promotes):
byte → short → int → long → float → double
```

**Method resolution order:**
1. Exact match
2. Widening (no boxing)
3. Autoboxing
4. Varargs

When two methods require the same number of widening conversions, it's ambiguous.

---

## Problem 5: Find All Pairs That Sum to Target (Using Streams)

```java
List<Integer> list1 = List.of(1, 2, 3, 4);
List<Integer> list2 = List.of(5, 6, 7, 8);
int target = 10;
// Output: [2, 8], [3, 7], [4, 6]
```

### Solution

```java
import java.util.List;
import java.util.stream.Collectors;

public class PairFinder {

    public static List<List<Integer>> findPairs(List<Integer> list1,
                                                List<Integer> list2,
                                                int target) {
        return list1.stream()
            .flatMap(a -> list2.stream()
                .filter(b -> a + b == target)
                .map(b -> List.of(a, b))
            )
            .collect(Collectors.toList());
    }

    public static void main(String[] args) {
        List<Integer> list1 = List.of(1, 2, 3, 4);
        List<Integer> list2 = List.of(5, 6, 7, 8);
        int target = 10;

        List<List<Integer>> result = findPairs(list1, list2, target);
        result.forEach(pair -> System.out.println(pair));
        // [2, 8]
        // [3, 7]
        // [4, 6]
    }
}
```

**Step-by-step trace:**
```
list1.stream() → 1, 2, 3, 4

For a=1: list2.stream().filter(b -> 1+b == 10) → b=9 (not in list2) → empty
For a=2: list2.stream().filter(b -> 2+b == 10) → b=8 ✓ → [2, 8]
For a=3: list2.stream().filter(b -> 3+b == 10) → b=7 ✓ → [3, 7]
For a=4: list2.stream().filter(b -> 4+b == 10) → b=6 ✓ → [4, 6]

Result: [[2, 8], [3, 7], [4, 6]]
```

**Optimized solution using HashSet (O(n) instead of O(n²)):**
```java
public static List<List<Integer>> findPairsOptimized(List<Integer> list1,
                                                      List<Integer> list2,
                                                      int target) {
    Set<Integer> set2 = new HashSet<>(list2);  // O(n) lookup
    return list1.stream()
        .filter(a -> set2.contains(target - a)) // O(1) lookup
        .map(a -> List.of(a, target - a))
        .collect(Collectors.toList());
}
```

---

## Problem 6: Array Rearrangement (Segregate 0s and 1s)

**Input 1:** `{1,0,1,0,1,0}` → **Output:** `{1,1,1,0,0,0}`
**Input 2:** `{1,1,1,0,0,0}` → **Output:** `{1,0,1,0,1,0}`

### Part A: Move all 1s before 0s (Sort/Partition approach)

```java
// Approach: Two-pointer Dutch National Flag
public static int[] moveonesFirst(int[] arr) {
    int left = 0, right = arr.length - 1;

    while (left < right) {
        while (left < right && arr[left] == 1) left++;   // find 0 from left
        while (left < right && arr[right] == 0) right--; // find 1 from right
        if (left < right) {
            int temp = arr[left];
            arr[left] = arr[right];
            arr[right] = temp;
        }
    }
    return arr;
}

// Test:
int[] input1 = {1, 0, 1, 0, 1, 0};
System.out.println(Arrays.toString(moveonesFirst(input1)));
// Output: [1, 1, 1, 0, 0, 0]
```

**Explanation:**
- `left` starts at 0, moves right until it finds a `0`
- `right` starts at end, moves left until it finds a `1`
- Swap them
- Repeat until pointers meet

---

### Part B: Interleave 1s and 0s (alternating)

**Input:** `{1,1,1,0,0,0}` → **Output:** `{1,0,1,0,1,0}`

```java
// Approach: Collect 1s and 0s, then interleave
public static int[] interleave(int[] arr) {
    List<Integer> ones = new ArrayList<>();
    List<Integer> zeros = new ArrayList<>();

    for (int num : arr) {
        if (num == 1) ones.add(num);
        else zeros.add(num);
    }

    int[] result = new int[arr.length];
    int idx = 0, i = 0, j = 0;

    // Alternate: 1, 0, 1, 0, ...
    while (i < ones.size() && j < zeros.size()) {
        result[idx++] = ones.get(i++);
        result[idx++] = zeros.get(j++);
    }

    // Append remaining
    while (i < ones.size())  result[idx++] = ones.get(i++);
    while (j < zeros.size()) result[idx++] = zeros.get(j++);

    return result;
}

// Test:
int[] input2 = {1, 1, 1, 0, 0, 0};
System.out.println(Arrays.toString(interleave(input2)));
// Output: [1, 0, 1, 0, 1, 0]
```

**Stream solution for interleave:**
```java
public static int[] interleaveStream(int[] arr) {
    List<Integer> ones  = IntStream.of(arr).filter(x -> x == 1).boxed().collect(Collectors.toList());
    List<Integer> zeros = IntStream.of(arr).filter(x -> x == 0).boxed().collect(Collectors.toList());

    int size = Math.max(ones.size(), zeros.size());
    int[] result = new int[arr.length];
    int idx = 0;

    for (int i = 0; i < size; i++) {
        if (i < ones.size())  result[idx++] = ones.get(i);
        if (i < zeros.size()) result[idx++] = zeros.get(i);
    }
    return result;
}
```

---

## Problem 7: Word Break II (Sentence Segmentation)

**Input:** `s = "catsanddog"`, `wordDict = ["cat","cats","and","sand","dog"]`
**Output:** `["cats and dog", "cat sand dog"]`

### Solution: DFS + Memoization (Backtracking)

```java
import java.util.*;

public class WordBreak {

    public static List<String> wordBreak(String s, List<String> wordDict) {
        Set<String> dict = new HashSet<>(wordDict);
        Map<Integer, List<String>> memo = new HashMap<>();
        return dfs(s, 0, dict, memo);
    }

    /**
     * Returns all valid sentences starting from index `start`
     * memo[start] = list of all sentences possible from index start onwards
     */
    private static List<String> dfs(String s, int start,
                                     Set<String> dict,
                                     Map<Integer, List<String>> memo) {
        if (memo.containsKey(start)) {
            return memo.get(start);  // cached result
        }

        List<String> result = new ArrayList<>();

        // Base case: reached end of string
        if (start == s.length()) {
            result.add(""); // empty string marks valid end
            return result;
        }

        // Try every possible end position
        for (int end = start + 1; end <= s.length(); end++) {
            String word = s.substring(start, end);

            if (dict.contains(word)) {
                // Recursively get all sentences from 'end' position
                List<String> suffixes = dfs(s, end, dict, memo);

                for (String suffix : suffixes) {
                    // Combine current word with each suffix
                    String sentence = suffix.isEmpty() ? word : word + " " + suffix;
                    result.add(sentence);
                }
            }
        }

        memo.put(start, result);  // cache for this start position
        return result;
    }

    public static void main(String[] args) {
        List<String> result = wordBreak(
            "catsanddog",
            Arrays.asList("cat", "cats", "and", "sand", "dog")
        );
        System.out.println(result);
        // [cats and dog, cat sand dog]
    }
}
```

**Trace through the recursion:**
```
wordBreak("catsanddog", dict)
 = dfs(s, 0)

dfs(s, 0):  s[0..] = "catsanddog"
  try "c"      → not in dict
  try "ca"     → not in dict
  try "cat"    → IN DICT ✓
    dfs(s, 3): s[3..] = "sanddog"
      try "s"     → not in dict
      try "sa"    → not in dict
      try "san"   → not in dict
      try "sand"  → IN DICT ✓
        dfs(s, 7): s[7..] = "dog"
          try "d"    → not in dict
          try "do"   → not in dict
          try "dog"  → IN DICT ✓
            dfs(s, 10): start == length → return [""]
          "dog" + "" → "dog"
          returns ["dog"]
        "sand" + "dog" → "sand dog"
        returns ["sand dog"]
      try "sandd", "sanddo", "sanddog" → not in dict
      returns ["sand dog"]
    "cat" + "sand dog" → "cat sand dog"

  try "cats"   → IN DICT ✓
    dfs(s, 4): s[4..] = "anddog"
      try "a"    → not in dict
      try "an"   → not in dict
      try "and"  → IN DICT ✓
        dfs(s, 7) = ["dog"]  (cached!)
        "and dog"
      try "andd", "anddo", "anddog" → not in dict
      returns ["and dog"]
    "cats" + "and dog" → "cats and dog"

Result: ["cat sand dog", "cats and dog"]
```

**Time Complexity:** O(n³) with memoization (n = string length)
**Space Complexity:** O(n²) for memoization map

---

## Quick Reference: Output Prediction Questions

```java
// Q1: What does this print?
String a = "hello";
String b = "hello";
String c = new String("hello");
System.out.println(a == b);        // true  (string pool, same reference)
System.out.println(a == c);        // false (c is heap object)
System.out.println(a.equals(c));   // true  (same content)

// Q2: Integer cache (-128 to 127)
Integer x = 127;
Integer y = 127;
System.out.println(x == y);   // true  (cached)
Integer p = 128;
Integer q = 128;
System.out.println(p == q);   // false (different objects)
System.out.println(p.equals(q)); // true

// Q3: Final variable
final int[] arr = {1, 2, 3};
arr[0] = 99;          // ALLOWED – final means reference can't change
arr = new int[]{};    // ERROR – can't reassign final reference

// Q4: Try-catch-finally return
public int tricky() {
    try {
        return 1;
    } finally {
        return 2; // finally ALWAYS runs, overrides try's return
    }
}
// Returns 2

// Q5: Static initialization order
class Demo {
    static int x = compute();
    static int y = 10;
    static int compute() { return y + 5; } // y not yet initialized!
}
// Demo.x = 0 + 5 = 5  (y=0 at time compute() runs during static init)
// Demo.y = 10
```

---

## Tips for Coding Interviews

```
1. CLARIFY before coding:
   - Input constraints (null? empty? negative?)
   - Expected output format
   - Allowed time/space complexity?

2. THINK ALOUD:
   - State your approach before coding
   - Mention trade-offs (brute force vs optimal)

3. START with brute force, then optimize:
   - "Naive approach is O(n²), can we do O(n) with a HashMap?"

4. EDGE CASES:
   - Empty input, single element, all same characters
   - Duplicates, negatives, overflow

5. TEST with examples:
   - Trace through your algorithm manually before writing
   - Test with given examples + edge cases

6. CLEAN CODE:
   - Meaningful variable names
   - Extract helper methods
   - Don't abbreviate unnecessarily
```
