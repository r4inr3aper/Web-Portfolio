export interface LearningPost {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  readTime: string;
  category: string;
  slug: string;
}

export const learningPosts: LearningPost[] = [
  {
    id: 1,
    title: "Making Search Feel Smart (Without AI)",
    excerpt: "Search doesn't break because data is wrong â€” it breaks because humans aren't precise. Fuzzy search forgives typos, half-remembered words and imperfect queries. Here's how it actually works.",
    content: `# Making Search Feel Smart (Without AI)

> NOTE: If you just want the code, check out [Fuse.js docs](https://fusejs.io/) or skip to the ==Fuse.js: Practical Fuzzy Search== section. The algorithm deep-dive is optional but worth it if you're curious about how things actually work under the hood.

I learned this while working at a fintech startup: search breaks when it demands perfection. Users search "mutual fand" instead of "mutual fund" and get zero results. They type "mutual fnd" (missing a letter) or "mutual fundd" (extra letter) â€” and exact matching gives empty output.

Fuzzy search fixes this by measuring similarity instead of exact matches. It forgives typos, handles partial words and ranks results by how close they are. Here's how it actually works.

## What Is Fuzzy Search?

**The core idea:** Instead of asking "Do these strings match exactly?", fuzzy search asks ==**"How similar are these strings?"**== 

Once you can measure similarity, you can:
- Rank results by how close they are (best matches first)
- Forgive typos and misspellings
- Handle partial matches ("fund" matches "funds")

**What the output looks like:**

When you search "mutual fand" (typo), fuzzy search returns ranked results:

\`\`\`
Query: "mutual fand"

Results (ranked by similarity):
1. "Mutual Fund" (distance: 1, closest match)
2. "Mutual Funds" (distance: 2)
3. "Mutual Fund Index" (distance: 3)
\`\`\`

Instead of zero results, you get matches ordered by how close they are to your query. ==The best match appears first==, even with typos.

==It's search with empathy== â€” understanding that humans make mistakes.

## How Do We Measure "Closeness"?

There's no single best algorithm. It depends on the use case. Here are the ones you actually need to know.

### 1. Hamming Distance

Counts how many characters need to be replaced so that the strings match. ==Simple, but limited==.

\`\`\`
fund â†’ fand  (distance = 1, replace 'u' with 'a')
hello â†’ heppo  (distance = 2, replace first 'l' with 'p' and second 'l' with 'p')
\`\`\`

**Key insight:** ==Lower distance = closer match==. When searching, results with the smallest Hamming distance are ranked highest because they require fewer changes to match.

**Limitation:** works only when both strings are the same length. If lengths differ, Hamming distance doesn't apply.

**Good for:**
- fixed-length IDs (e.g. phone numbers)
- codes (ISBNs, barcodes, error-correcting codes)

### 2. Levenshtein Distance (The Default Choice)

Allows three operations: replace, insert and delete unlike just replace in Hamming distance. ==This is the one you'll actually use==.

\`\`\`
fund â†’ fnd   (distance = 1, delete 'u')
fund â†’ fundd (distance = 1, insert 'd')
fund â†’ fand  (distance = 1, replace 'u' with 'a')
man â†’ human  (distance = 2, insert 'h' and 'u')
kitten â†’ sitting (distance = 3, replace 'k'â†’'s', 'e'â†’'i', insert 'g')
\`\`\`

This is what most fuzzy search systems use under the hood. [Wikipedia has a solid explanation](https://en.wikipedia.org/wiki/Levenshtein_distance) if you want the formal definition.

## How Levenshtein Actually Works

You could brute-force all possibilities using recursion and compare all possibilities. That explodes fast â€” O(3^max(n,m)) bad news.

Instead, we use **Dynamic Programming** (aka the ==Wagnerâ€“Fischer algorithm==). This is similar to classic DP problems like [Longest Common Subsequence](https://leetcode.com/problems/longest-common-subsequence/description/) â€” same table-building approach, but for edit distance.

> NOTE: If DP tables make you dizzy, just remember: we're building a 2D cache where each cell stores the minimum edits to match strings up to that point. The bottom-right cell is our answer.

Here's what the DP table looks like when comparing "man" vs "human". The ==green highlights== show the matches (mâ†’m, aâ†’a, nâ†’n) and the bottom-right value of \`2\` is our final answer â€” it takes 2 edits to transform "man" into "human" (insert "h" and "u" at the start).

![Levenshtein distance DP table showing comparison of man vs human with green highlights indicating matches](/learnings/fuzzy-dp-table.png)

==Reading the table:== Each cell tells you the minimum edits needed to match substrings up to that point. Start from top-left (0), fill row-by-row and the bottom-right cell gives you the answer. The green cells show where characters match â€” when that happens, you take the diagonal value (no edit needed).

**The Algorithm:**

\`\`\`cpp
int levenshteinDistance(const string& str1, const string& str2) {
  int m = str1.length();
  int n = str2.length();
  vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));

  // Base cases
  for (int i = 0; i <= m; i++) dp[i][0] = i;
  for (int j = 0; j <= n; j++) dp[0][j] = j;

  // Fill the DP table
  for (int i = 1; i <= m; i++) {
    for (int j = 1; j <= n; j++) {
      if (str1[i - 1] == str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]; // match
      } else {
        dp[i][j] = min({
          dp[i - 1][j] + 1,     // delete
          dp[i][j - 1] + 1,     // insert
          dp[i - 1][j - 1] + 1  // replace
        });
      }
    }
  }

  return dp[m][n];
}
\`\`\`

**How it works:**
- Build a 2D table where rows = string A, columns = string B
- Each cell = minimum edits so far
- Moves: top â†’ delete, left â†’ insert, diagonal â†’ replace/match
- ==Bottom-right cell = our answer==

Time complexity: **O(n Ã— m)** â€” ==fast enough for real products==. For reference, matching two 50-char strings takes ~2500 operations. Negligible on modern hardware.

> NOTE: Want to visualize it? [This interactive demo](http://www.let.rug.nl/kleiweg/lev/) shows the DP table being built step-by-step. Worth 2 minutes to really grok it.

## Other Distance Methods

Along with Hamming and Levenshtein, there are other approaches:

- [Longest Common Substring](https://leetcode.com/problems/longest-common-substring/) â€” useful when you care about ==contiguous matches==
- Letter Frequency Matching â€” good for ==anagram-like matching==
- Phonetic matching (e.g., [Soundex](https://en.wikipedia.org/wiki/Soundex)) â€” matches ==sounds-alike== words ("Smith" â‰ˆ "Smyth")

They all solve the same problem â€” ==string similarity== â€” using different heuristics depending on context. Most products stick with Levenshtein because it's ==predictable and works well enough==.

## Fuse.js: Practical Fuzzy Search

In frontend-heavy apps, you usually don't reinvent this. ==Just use [Fuse.js](https://fusejs.io/)==. It's battle-tested, fast and handles all the edge cases.

**Basic Setup:**

\`\`\`javascript
import Fuse from 'fuse.js';

const options = {
  keys: ['title', 'description'],
  threshold: 0.4,  // 0 = exact match, 1 = match anything
  includeScore: true,
  minMatchCharLength: 2
};

const fuse = new Fuse(items, options);
const results = fuse.search('fuzzy query');
\`\`\`

**What actually matters when configuring it:**

\`\`\`javascript
{
  threshold: 0.4,        // ==how forgiving search is== (0-1)
  caseSensitive: false,  // usually keep this false
  keys: ['title', 'name'], // ==which fields matter more==
  tokenize: true,        // splits queries into tokens
  ignoreLocation: false  // whether position matters
}
\`\`\`

Internally, it's still string matching â€” just wrapped in ==good defaults and ranking logic==.

> NOTE: The \`threshold\` is the most important knob. Start with 0.4 and adjust based on user feedback. Lower = stricter, higher = more forgiving. I've shipped products with 0.3 (strict) and 0.6 (very forgiving) depending on the use case.

I usually wrap Fuse.js in a small helper so the rest of the app doesn't care how search works:

\`\`\`javascript
// searchHelper.js
export function createSearch(items) {
  const fuse = new Fuse(items, {
    keys: ['title', 'description'],
    threshold: 0.4
  });

  return (query) => {
    if (!query) return items;
    return fuse.search(query).map(result => result.item);
  };
}
\`\`\`

==Abstracting search logic== makes it easy to swap implementations later (e.g., move to backend search).

## From DP Tables to Vectors

Conceptually:
- DP tables are 2D
- Modern systems turn strings into ==vectors== (embeddings)
- Similarity becomes ==distance in high-dimensional space==

![2D and 3D approach to processing - from DP tables to vector embeddings](/learnings/2D+3Dapproach.png)

That's how fuzzy search quietly evolves into:
- ==vector search== (e.g., [Pinecone](https://www.pinecone.io/), [Qdrant](https://qdrant.tech/))
- embeddings (e.g., [OpenAI embeddings](https://platform.openai.com/docs/guides/embeddings))
- ==semantic search== (understands meaning, not just characters)

> NOTE: Don't jump to vector search unless you actually need it. For most apps, ==Levenshtein/Fuse.js is enough==. Vector search adds latency, cost (embedding API calls) and complexity. Ship fuzzy first, upgrade if users need semantic understanding. ==Vector search is commonly used in RAG (Retrieval-Augmented Generation) systems== where you need to find semantically similar documents/context, not just typo-tolerant string matching.

## The MVP Footnote

If your dataset is huge: ==**Don't do fuzzy search on the frontend.**== You'll block the UI and regret it.

**Frontend fuzzy search is great for:**
- ==small lists (< 1000 items)==
- filters (e.g., dropdown autocomplete)
- ==instant feedback== (no network roundtrip)

**For large datasets:**
- move it to the backend (Elasticsearch, Algolia, Typesense)
- ==index aggressively== (precompute distances if possible)
- consider ==debouncing/throttling== if users type fast

## Conclusion

Fuzzy search isn't about complex algorithms â€” it's about ==measuring similarity instead of demanding perfection==. Under the hood, it's Levenshtein distance and a DP table. In practice, it's [Fuse.js](https://fusejs.io/) with a few lines of code.

==Ship fuzzy search early== â€” it's one of the highest-ROI features you can add. Most products don't need vector search or semantic understanding. They just need to forgive typos and rank results. Let humans be human.

If you want to dive deeper:
- [LeetCode Edit Distance](https://leetcode.com/problems/edit-distance/) â€” implement Levenshtein yourself
- [Fuse.js documentation](https://fusejs.io/) â€” production-ready fuzzy search
- [Elasticsearch fuzzy queries](https://www.elastic.co/guide/en/elasticsearch/reference/current/query-dsl-fuzzy-query.html) â€” backend implementation
- [Soundex algorithm](https://en.wikipedia.org/wiki/Soundex) â€” phonetic matching

> NOTE: Questions or thoughts? Hit me up on [X](https://x.com/bedantaxdev) or [GitHub](https://github.com/r4inr3aper). Always down to nerd out about algorithms and product decisions.

Thanks for reading, see you in the next blog <3`,
    date: "2025-12-20",
    readTime: "6 min read",
    category: "Web Development",
    slug: "making-search-feel-smart-without-ai",
  },
  {
    id: 2,
    title: "Mapping the RAG Iceberg",
    excerpt:
      "RAG isn't one pipeline anymore. It's an entire design space — from basic retrieval to self-correcting, agentic systems. This post walks through that landscape using a simple iceberg mental model.",
    content: `# Mapping the RAG Iceberg

I built my first RAG pipeline in a weekend. It worked on the demo. It fell apart in production.

The queries were slightly off. The chunks were too broad. The model hallucinated with full confidence. I thought I'd done something wrong but it turns out, I'd just hit the ceiling of basic RAG.

That weekend sent me down a rabbit hole I still haven't fully climbed out of.

> I used to think RAG was simple. ==retrieve → prompt → answer==
> You embed the query, pull the most relevant chunks from a vector database and send them to the model. Done.
> Then I started reading papers. Hybrid RAG. Self-RAG. CRAG. RAPTOR. Agentic RAG.
> At first it felt like the AI community was inventing a new acronym every week.
> But after digging deeper I realized something:
> ==Almost all of them exist for the same reason.==
> Basic RAG breaks in predictable ways.

Once you see those failure modes, the whole landscape starts making sense.

This post is my attempt to map that iceberg.

![RAG iceberg showing simple RAG at the top and more complex architectures deeper below the surface](/iceberg.png)

## Why Basic RAG Breaks

A basic RAG pipeline looks like this:

\`\`\`flow
User question → Embed query → Vector search → Top-k chunks → LLM answer
\`\`\`

This works surprisingly well.

If you're building:
- FAQ bots
- documentation assistants
- product help centers

Basic RAG can get you 80% of the way there.

But it has one fundamental weakness:

> ==**Basic RAG trusts retrieval blindly.**==

If the retrieval step is wrong, everything after it is wrong.

And retrieval fails more often than you might expect.

Here's how it looks end-to-end:

![Basic RAG pipeline — query goes in, vector search finds relevant chunks, LLM generates a grounded answer](/basicrag.png)
*A basic RAG pipeline: the user query is embedded, matched against a vector store, and the top-k chunks are passed as context before the LLM generates a response.*

### Failure Mode #1: Retrieval Misses the Right Document

Vector search is great at semantic similarity.

But it struggles with:
- exact error codes
- API names
- legal IDs
- unusual tokens

**Example:**

You ask:

*"How do I fix ERR_CONN_RESET_547?"*

Your documentation contains the exact error code.

But embeddings don't understand random strings very well.

So the system retrieves something like:

*"Troubleshooting connection errors"*

Close — but not helpful.

This is where Hybrid RAG comes in.

## Fix #1: Better Retrieval

**Hybrid RAG** combines two retrieval methods:

- **Vector search** (semantic similarity)
- **+**
- **Keyword search** (BM25)

Vector search understands meaning.

Keyword search catches exact matches.

The system merges both results and reranks them.

Now error codes, IDs, and API names stop slipping through the cracks.

Result: ==you get the "fuzzy understanding" of vectors *and* the precision of keyword search==.

---

### Failure Mode #2: The Answer Needs Multiple Facts

Some questions can't be answered from a single document.

**Example:**

*"Who founded the company that created ChatGPT?"*

You need two facts:

1. ChatGPT → created by OpenAI
2. OpenAI → founders

Basic RAG retrieves once and stops.

So it often misses the second piece.

## Fix #2: Multi-Step Retrieval

Instead of retrieving once, the system retrieves in steps:

\`\`\`flow
Query → Retrieve → Reason about results → Retrieve again
\`\`\`

Now the system can connect facts across documents.

This idea appears in many forms:
- **Multi-Hop RAG** — each hop is driven by what the previous hop returned
- **Iterative RAG** — retrieve, generate a partial answer, identify gaps, retrieve again
- **Reasoning-driven retrieval** — use the model's reasoning to decide what to fetch next

But the core idea is simple:

==retrieval becomes a loop instead of a single step.==

---

### Failure Mode #3: Retrieval Looks Fine But the Answer Is Still Wrong

This is the sneaky one.

The retrieved documents are ==technically relevant==.

But the model answers confidently anyway — using slightly wrong chunks — and you have no idea.

Basic RAG has no self-check.

It doesn't ask: *"Are these chunks actually useful for this question?"*

It just answers.

## Fix #3: Systems That Question Retrieval

**Self-RAG** lets the model evaluate its own retrieval:

1. Retrieve documents
2. Have the model **score / critique** them — *"Is this actually relevant?"*
3. Optionally **re-retrieve** or expand the search
4. Then answer

So retrieval isn't "fire once and pray" — it becomes ==reflective and adaptive==.

**CRAG (Corrective RAG)** goes further.

If the retrieved documents are off-topic, low quality, or missing key facts — CRAG:
- detects the failure
- **corrects the retrieval step**: reformulates the query, changes the source, or tries another index

Think of it as a ==safety net== layered on top of naive RAG.

---

### Failure Mode #4: Knowledge Doesn't Live in Flat Chunks

Most RAG systems chop documents into flat, fixed-size chunks.

But knowledge isn't flat.

A research paper has:
- an abstract (high-level summary)
- sections (mid-level structure)
- paragraphs and tables (fine-grained details)

When you chop it into uniform chunks, you lose the structure.

And retrieving a random paragraph without its surrounding context often gives the model ==incomplete or misleading information==.

## Fix #4: Systems That Think Like Agents

**RAPTOR** stores documents in a **tree** instead of flat chunks:
- higher levels → summaries of bigger sections
- lower levels → fine-grained details

At query time:
- retrieve from the top first (high-level summaries)
- follow relevant branches down to details only when needed

This gives you more structured retrieval and less noise in the prompt.

**Graph RAG** goes even further — it builds a **knowledge graph**:
- nodes → entities (people, companies, papers, APIs)
- edges → relationships (founded, acquired, depends on, mentions)

Retrieval becomes: "walk the graph along relevant edges" — collecting context that is ==structurally related==, not just semantically close.

This shines in complex research, multi-entity reasoning, and anything that looks like traversing a network of facts.

---

### Failure Mode #5: The Problem Is Too Complex for a Single Pipeline

Some tasks can't be solved with a fixed retrieve → answer loop.

**Example:**

*"Compare the refund policies of these three vendors, check if any conflict with EU consumer law, and summarize the risks."*

You need to:
1. retrieve from multiple sources
2. reason across them
3. possibly call external tools
4. synthesize a structured answer

A single pipeline can't handle this. It needs ==planning==.

And that's where the iceberg goes very deep.

**Agentic RAG** uses agents that can:
- retrieve
- reason
- plan
- call tools / APIs
- loop until a goal is satisfied

For example, an agentic RAG system might:
1. Read your question
2. Plan a sequence of steps
3. Call a search tool multiple times
4. Call a calculator or code executor
5. Stitch together a final answer with citations

It feels less like "one LLM call" and more like ==a small team of specialists working together==.

---

## The Deep End

At the very bottom of the iceberg, RAG stops being a component bolted on top of a model.

**REALM** and similar ideas **train the model *with* retrieval from the start**:
- the retriever is part of the model
- training updates **both**: language modeling + retrieval

This means the model learns *how to look things up* as part of its training objective.

Retrieval isn't an afterthought — ==it's baked into how the model thinks==.

## The Big Insight: RAG Is a Design Space

What surprised me while exploring these systems is that **RAG is not a single technique**.

It's a **design space**.

Every layer of the iceberg is a targeted fix for a specific failure mode:

| Problem | Fix |
|---|---|
| Embeddings miss exact keywords | Hybrid RAG |
| Answer needs multiple facts | Multi-Hop / Iterative RAG |
| Retrieval looks fine but answers are wrong | Self-RAG, CRAG |
| Knowledge doesn't live in flat chunks | RAPTOR, Graph RAG |
| Task needs planning | Agentic RAG |
| Retrieval should be part of training | REALM |

Once you see the iceberg, you stop asking *"Should I use RAG?"* and start asking:

==**"Which layer of the iceberg do I actually need for this problem?"**==

## Conclusion

The RAG universe is evolving fast — new architectures appear almost every month.

But they're not random.

They're all responses to the same thing: ==basic RAG breaks in predictable ways==.

Once you internalize the failure modes, the whole landscape makes sense.

My takeaway if you're building with RAG today:
- **Start at the surface.** Basic RAG is often enough.
- **Only dive deeper when you hit a real failure mode.** Not because a paper looks cool.
- **Name the problem before you pick the fix.**

And if you find a new layer of the iceberg I missed, I'd love to hear about it.

> NOTE: Questions or thoughts? Hit me up on [X](https://x.com/bedantaxdev) or [GitHub](https://github.com/r4inr3aper). Always down to talk about AI systems and how they actually work under the hood.

Thanks for reading, see you in the next blog <3`,
    date: "2026-03-09",
    readTime: "8 min read",
    category: "AI / ML",
    slug: "i-tried-to-map-the-rag-iceberg",
  },
  {
    id: 3,
    title: "How OpenAI Skydive Works: Computer Use at the Speed of Thought",
    excerpt:
      "OpenAI's Skydive lets ChatGPT see your screen and act on it in real time while you talk. This post breaks down why the old screenshot loop was slow, what OpenAI rebuilt to make it real-time, how to read its speed numbers with Amdahl's law, and what's documented versus inferred.",
    content: `# How OpenAI Skydive Works: Computer Use at the Speed of Thought

> NOTE: OpenAI hasn't published Skydive's internals. Everything here is marked as either ==documented== (from OpenAI's launch page or named reporting) or ==my inference== (an engineer's best reading of how you'd build it). If you just want the facts, skip to ==The Numbers==.

For the last couple of years, watching an AI use a computer felt like watching someone screen-share over a bad connection. Screenshot. Pause. Think. Click. Pause. Screenshot again.

Skydive is OpenAI's attempt to kill that pause. It launched on December 14, 2026 as part of the ChatGPT desktop app: you talk (or type), and it sees your screen, clicks, types and moves between apps in real time while you keep talking to it.

OpenAI's headline claim is that it's ==more than 10× faster== than ChatGPT's existing computer use. The interesting part isn't the number. It's *why* the old approach was slow and what OpenAI rebuilt to make it fast.

Here's how it actually works.

## What Skydive Actually Is

**Documented** (OpenAI's launch page and reporting from TechCrunch and SiliconANGLE):

- A new interface in the ChatGPT desktop app, on macOS first and on Windows since an update dated December 18, 2026
- You speak or type, and can switch between the two in the same session
- It sees the screen, clicks, types and browses across apps
- It can draw on top of your screen: circling where to click, adding notes
- You can interrupt, redirect or take over at any time
- It can start on the first step ==while you're still describing the task==
- It was built by OpenAI's frontier interfaces team, led by Ari Weinstein

So it's not a new chatbot. It's a ==new control loop== between a model and your computer.

## Why the Old Loop Was Slow

Classic computer use (OpenAI's earlier version included) works in turns:

\`\`\`flow
Take screenshot → Upload → Model reads + reasons → Send action → Execute → Wait for UI → Repeat
\`\`\`

Every single click pays for the ==entire round trip==. Nothing overlaps. The model can't see anything between screenshots, so it acts, then waits, then looks again.

Here's a toy model of why that hurts. The per-step numbers are made up, but the shape of the problem is real:

\`\`\`python
# Toy model: why a turn-based computer-use loop is slow.
# Every number below is made up for illustration, not measured from OpenAI.

STEPS = 40  # clicks, keystrokes and scrolls in a typical task

turn_based = {          # seconds per step, paid in sequence every time
    "capture + upload screenshot": 0.4,
    "model reads image + reasons": 3.0,
    "send action back + execute": 0.3,
    "wait for the UI to settle": 0.8,
}

def total(loop):
    per_step = sum(loop.values())
    return per_step, per_step * STEPS

per_step, task = total(turn_based)
print(f"turn-based: {per_step:.1f} s/step -> {task / 60:.1f} min per task")

# Amdahl's law: if only part of the task gets faster, the rest caps the win.
def overall_speedup(fraction_sped_up, factor):
    return 1 / ((1 - fraction_sped_up) + fraction_sped_up / factor)

def implied_fraction(observed, factor):
    """Solve Amdahl backwards: what share of time must the factor apply to?"""
    return (1 - 1 / observed) / (1 - 1 / factor)

observed = 11 / 2   # OpenAI: OSWorld 2.1 tasks went from ~11 min to ~2 min
for factor in (17, 26):
    f = implied_fraction(observed, factor)
    print(f"{factor}x faster responses -> {f:.0%} of old task time was the model loop")

print(f"check: {overall_speedup(0.87, 17):.1f}x overall")
\`\`\`

**Output:**

\`\`\`
turn-based: 4.5 s/step -> 3.0 min per task
17x faster responses -> 87% of old task time was the model loop
26x faster responses -> 85% of old task time was the model loop
check: 5.5x overall
\`\`\`

**Key insight:** in a turn-based loop, latency ==multiplies by the number of steps==. A task with 40 actions pays the round trip 40 times. Shave one second off the loop and you save 40 seconds.

## Reading OpenAI's Numbers Like an Engineer

OpenAI gives two different kinds of speedup, and they measure different things:

- **Response time:** how quickly the model sees new information and clicks. ==17× faster== on the Default tier and ==26× faster== on the Fastest tier, against existing computer use running GPT-6.1 Terra on its Fast tier
- **Task time:** on the OSWorld 2.1 benchmark, tasks went from ==about 11 minutes to about 2 minutes==, with similar accuracy. That's roughly 5.5×

Why isn't a 17× faster loop a 17× faster task? ==Amdahl's law==. Only part of the task got faster. The apps themselves didn't. OpenAI says so directly: Skydive is still limited by how fast apps and websites load, and some apps limit how fast they can be operated.

Running Amdahl backwards (the second half of the code above) says that for a 17–26× faster loop to produce a 5.5× faster task, ==roughly 85–87% of the old task time must have been the model's own loop==. The remaining ~13–15% is everything Skydive can't speed up.

> NOTE: That split is my inference, not an OpenAI figure. OpenAI doesn't say which tier the OSWorld runs used, so I show both. The takeaway still holds: in the old system, ==the model loop was the bottleneck==, not the apps.

One more sanity check. Hanson Wang, on OpenAI's research team, told TechCrunch that the fastest mode can click ==300 times per minute==. That's 5 clicks a second, or ==one action every 200 ms==. That's in the range of a fast human, and a long way from 4–5 seconds per step.

## Change #1: Video Instead of Screenshots

**Documented:** instead of the screenshot loop, Skydive sends ==a live video feed of the entire desktop==, so the model can see the screen continuously, including while actions are happening.

**My inference:** this changes the loop from *request a frame, then think* to *frames are always arriving*. Three things fall out of that:

- No "capture + upload" step sitting in front of every action
- The model can see the result of a click as it lands, instead of waiting for the next screenshot to find out
- Consecutive desktop frames are mostly identical, which is exactly what video encoding is built to exploit

OpenAI doesn't publish a frame rate, a resolution or a latency in milliseconds, so I won't make one up.

## Change #2: Voice as Audio Tokens

**Documented:** your voice goes ==straight into the model as a stream of audio tokens==.

**My inference:** the usual voice pipeline is a chain:

\`\`\`flow
Mic → Speech-to-text → Wait for you to stop talking → Text to model → Model starts
\`\`\`

Every arrow is latency, and "wait for you to stop talking" is the worst one. Feeding audio tokens straight to the model deletes the transcription stage and lets the model listen *while* it watches the screen. That's what makes the documented behavior possible: starting the first step before you've finished the sentence.

## Change #3: Rebuild Everything in the Path

**Documented:** OpenAI says it optimized its ==inference stack== to stream real-time audio and images to the model as fast as possible, and rebuilt ==the software that connects the model to your computer== with an emphasis on speed and real-time control.

Ryan Hileman, on Skydive's product and engineering team, put it simply to TechCrunch:

> "The model, the network, and the client all have to perform at incredible speeds."

That's the real lesson. Latency is ==end-to-end==. A fast model behind a slow network, or a fast network driving a slow client, still feels slow. You only get real time if every hop is fast.

> NOTE: Reports differ on the model. SiliconANGLE says Skydive runs on GPT-6.1 Terra, TechCrunch names a model called Astra, and OpenAI's own page compares against Terra without naming what Skydive runs on. I'd treat the model name as unconfirmed.

## Change #4: The Human Always Wins

A real-time agent that clicks five times a second is great until it's clicking the wrong thing. So the control design matters as much as the speed.

**Documented:**
- User input ==takes priority== over Skydive's actions. Moving your mouse takes control back
- You can stop it with the on-screen button, by pressing Escape twice or with the same shortcut that started it
- Before some actions, like sending a message or permanently deleting files, it ==pauses for a few seconds== so you can review
- You can slow the cursor down to follow along, or speed it up

In systems terms this is ==preemption==. The human is a higher-priority interrupt than the agent, and the agent has to check for that interrupt constantly, not once per task.

Here's the pattern as code. This is an illustration of the behavior OpenAI describes, not OpenAI's code:

\`\`\`typescript
// Illustrative only: how a real-time agent loop can give the human priority.
// This is not OpenAI's code. It shows the pattern the product describes.

type Action = { kind: "click" | "type" | "scroll"; risky: boolean; describe: string };

interface Senses {
  latestFrame(): Uint8Array;          // newest screen frame, never a stale one
  userIsActive(): boolean;            // mouse moved or keys pressed by the human
  stopRequested(): boolean;           // stop button, Esc twice, or the shortcut
}

interface Agent {
  nextAction(frame: Uint8Array): Promise<Action | null>;
  safetyCheck(action: Action): Promise<boolean>;   // runs before anything executes
  confirm(action: Action, ms: number): Promise<boolean>;
  execute(action: Action): Promise<void>;
}

async function runSession(senses: Senses, agent: Agent): Promise<string> {
  while (true) {
    if (senses.stopRequested()) return "stopped by user";
    if (senses.userIsActive()) return "user took control";   // human input always wins

    const action = await agent.nextAction(senses.latestFrame());
    if (action === null) return "task done";

    if (!(await agent.safetyCheck(action))) return \`blocked: \${action.describe}\`;
    if (action.risky && !(await agent.confirm(action, 3000))) continue;  // pause, let the human veto

    if (senses.userIsActive() || senses.stopRequested()) continue;      // re-check right before acting
    await agent.execute(action);
  }
}

export { runSession };
\`\`\`

**What matters in this loop:**
- The human check runs ==before every action==, not once per task
- The safety check runs ==before execution==, not after
- Risky actions get a ==veto window== instead of a blocking dialog
- It re-checks for the human ==right before acting==, because a lot can change in the time the model takes to decide

## Change #5: Safety That Keeps Up

Prompt-by-prompt safety review doesn't work when the agent acts several times a second. There's no "prompt" boundary to check at.

**Documented:** OpenAI says its safeguards ==check what Skydive is about to say or do in real time==, and can block a response or stop an action before it happens.

**Reported by TechCrunch:** the safety system is two-stage. A ==probe reads the model's internal activations== and flags possible misbehavior, and flagged cases get follow-up review from ==a second reasoning system==. The probe was made larger than usual and still runs in real time.

**My inference:** this is a classic ==cascade==, the same pattern as spam filters or fraud detection:

\`\`\`flow
Every action → Fast probe on activations → Flagged? → Slower reasoning review → Allow or block
\`\`\`

The cheap check runs on everything and has to fit inside the latency budget. The expensive check only runs on the small slice the cheap one flags. That's how you get strong safety without paying the slow path on every click.

## Privacy

**Documented:**
- OpenAI says it ==doesn't save images or video of your screen or audio from your microphone== during Skydive use, for any reason
- If safety checks flag something, it may keep a transcript of what was said, a text summary of the screen and a log of Skydive's actions

## The Numbers

Everything in this table is from OpenAI's launch page unless marked otherwise:

| Metric | Value |
|---|---|
| Headline speedup vs. existing computer use | More than 10× |
| Response time, Default tier | 17× faster |
| Response time, Fastest tier | 26× faster |
| OSWorld 2.1 time per task | ~11 min → ~2 min, similar accuracy |
| Median human time on those tasks | 1.6 hours |
| Fastest-mode click rate (TechCrunch) | 300 clicks per minute |

And usage, which counts against existing ChatGPT and Codex limits. These are OpenAI's estimates if you spent your whole weekly allowance on Skydive:

| Plan | Skydive time per week |
|---|---|
| Pro 100 | ~5 hours |
| Pro 200 | ~10 hours |
| Pro 500, Default | ~25 hours |
| Pro 500, Fastest | ~2.7 hours |
| Business Premium | ~5 hours |

**My inference:** compare the two Pro 500 rows. The Fastest tier burns the same allowance about ==9× faster== (25 / 2.7 ≈ 9.3) for a 26× vs. 17× response time. Ari Weinstein told TechCrunch Skydive is "a bit compute-intensive to run", and those two rows show what that means: the last bit of speed is the most expensive.

At launch it's rolling out to Pro users outside the EEA, the UK and Switzerland, and to Business Premium users worldwide.

## What We Don't Know

Being honest about the gaps:

- **Frame rate and resolution** of the video feed: not published
- **Absolute latency** in milliseconds: not published, only relative speedups
- **The exact model:** reports disagree
- **How the probe is built:** only described at a high level
- **API access** for developers: not mentioned

Anything you read that states these confidently is a guess.

## The Big Insight

What surprised me most is that ==accuracy barely changed==. On OSWorld 2.1, Skydive is about as accurate as the old system. It just got there five times faster.

That tells you where the bottleneck was. Computer use didn't mainly need a smarter model. It needed a ==different architecture==:

| Old approach | Skydive |
|---|---|
| Screenshots on request | Continuous video feed |
| Speech-to-text, then text | Audio tokens straight to the model |
| One full round trip per action | Streaming loop, actions while you talk |
| Safety checked per prompt | Real-time safety cascade |
| Agent drives, human watches | Human input always preempts the agent |

Once the loop is fast enough, the interaction model changes. You stop delegating a task and waiting. You ==talk to your computer while it works==.

## Conclusion

Skydive isn't magic. It's what you get when you treat latency as the main feature: stream the screen instead of polling it, feed voice in directly, rebuild every hop between the model and the machine, and design safety and control to run at the same speed.

The lesson travels well beyond AI agents: ==if a loop runs many times, its latency is your product==.

If you want to dive deeper:
- [Meet Skydive](https://openai.com/index/meet-skydive/): OpenAI's launch page, with the numbers and safety details
- [TechCrunch's launch coverage](https://techcrunch.com/2026/12/14/openais-skydive-offers-high-speed-voice-controlled-computer-use/): the team quotes and the two-stage safety system
- [SiliconANGLE's launch coverage](https://siliconangle.com/2026/12/14/openai-launches-skydive-a-faster-real-time-way-for-chatgpt-to-operate-a-mac/): availability and how it differs from screenshot-based computer use

> NOTE: Questions or thoughts? Hit me up on [X](https://x.com/bedantaxdev) or [GitHub](https://github.com/r4inr3aper). Always down to nerd out about AI systems and how they actually work under the hood.

Thanks for reading, see you in the next blog <3`,
    date: "2026-12-24",
    readTime: "10 min read",
    category: "AI / ML",
    slug: "how-openai-skydive-works",
  },
];

export function getLearningPostBySlug(slug: string): LearningPost | undefined {
  return learningPosts.find((post) => post.slug === slug);
}

export function getAllLearningSlugs(): string[] {
  return learningPosts.map((post) => post.slug);
}


  