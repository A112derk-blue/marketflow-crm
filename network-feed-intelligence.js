(() => {
  "use strict";

  const network = window.MarketFlowNetwork;

  if (!network) {
    console.error("MarketFlow must load before network-feed-intelligence.js");
    return;
  }

  if (network.__feedIntelligenceInstalled) {
    console.warn("MarketFlow Feed Intelligence is already installed.");
    return;
  }

  const originalLoadFeed = network.loadFeed;
  const originalRenderPostCollection = network.renderPostCollection;

  if (
    typeof originalLoadFeed !== "function" ||
    typeof originalRenderPostCollection !== "function"
  ) {
    console.error("MarketFlow feed methods could not be found.");
    return;
  }

  const STOP_WORDS = new Set([
    "about", "above", "after", "again", "against", "also", "among",
    "and", "any", "are", "because", "been", "before", "being",
    "between", "both", "but", "can", "could", "did", "does",
    "doing", "down", "during", "each", "even", "every", "for",
    "from", "further", "get", "got", "had", "has", "have",
    "having", "here", "how", "into", "its", "just", "like",
    "make", "many", "more", "most", "much", "must", "new",
    "not", "now", "off", "only", "other", "our", "out",
    "over", "own", "same", "she", "should", "some", "such",
    "than", "that", "the", "their", "them", "then", "there",
    "these", "they", "this", "those", "through", "too",
    "under", "until", "upon", "very", "was", "were", "what",
    "when", "where", "which", "while", "who", "why", "will",
    "with", "would", "you", "your", "marketflow", "today",
    "people", "business", "businesses", "everyone"
  ]);

  function getSupabase() {
    try {
      return window.MF && window.MF.sb
        ? window.MF.sb()
        : null;
    } catch (_) {
      return null;
    }
  }

  function getCurrentUser() {
    try {
      return window.MF && window.MF.user
        ? window.MF.user()
        : null;
    } catch (_) {
      return null;
    }
  }

  function getSeenStorageKey(userId) {
    return "mf_seen_feed_" + userId;
  }

  function getSeenPosts(userId) {
    try {
      const stored = localStorage.getItem(getSeenStorageKey(userId));
      const parsed = stored ? JSON.parse(stored) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveSeenPosts(userId, posts) {
    try {
      const key = getSeenStorageKey(userId);
      const previous = JSON.parse(localStorage.getItem(key) || "[]");
      const combined = [...new Set([
        ...(Array.isArray(previous) ? previous : []),
        ...posts.map(post => String(post.id))
      ])];

      localStorage.setItem(key, JSON.stringify(combined.slice(-500)));
    } catch (_) {
      // Feed ranking continues even when browser storage is unavailable.
    }
  }

  function tokenize(value) {
    if (Array.isArray(value)) {
      value = value.join(" ");
    }

    return String(value || "")
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/[^a-z0-9+#.\s]/g, " ")
      .split(/\s+/)
      .filter(word =>
        word.length >= 3 &&
        !STOP_WORDS.has(word) &&
        !/^\d+$/.test(word)
      );
  }

  function countMatches(postWords, interestWords) {
    let matches = 0;

    for (const word of interestWords) {
      if (postWords.has(word)) {
        matches++;
      }
    }

    return Math.min(matches, 5);
  }

  async function getEngagement(postIds, sb) {
    const metrics = {
      reactions: new Map(),
      comments: new Map(),
      reposts: new Map()
    };

    if (!postIds.length) return metrics;

    const queries = await Promise.allSettled([
      sb.from("post_reactions")
        .select("post_id")
        .in("post_id", postIds),

      sb.from("post_comments")
        .select("post_id")
        .in("post_id", postIds),

      sb.from("post_reposts")
        .select("post_id")
        .in("post_id", postIds)
    ]);

    const targets = [
      metrics.reactions,
      metrics.comments,
      metrics.reposts
    ];

    queries.forEach((result, index) => {
      if (result.status !== "fulfilled" || result.value.error) {
        return;
      }

      const rows = result.value.data || [];

      rows.forEach(row => {
        const id = String(row.post_id);
        targets[index].set(
          id,
          (targets[index].get(id) || 0) + 1
        );
      });
    });

    return metrics;
  }

  async function getInterestWords(sb, user) {
    if (!user || !user.id) return new Set();

    try {
      const { data, error } = await sb
        .from("profiles")
        .select("headline,bio,skills,company")
        .eq("id", user.id)
        .maybeSingle();

      if (error || !data) return new Set();

      const combined = [
        data.headline,
        data.bio,
        data.skills,
        data.company
      ].filter(Boolean).join(" ");

      return new Set(tokenize(combined));
    } catch (_) {
      return new Set();
    }
  }

  function getAgeInHours(post) {
    const timestamp = new Date(post.created_at).getTime();

    if (!Number.isFinite(timestamp)) return 48;

    return Math.max(0, (Date.now() - timestamp) / 3600000);
  }

  function calculateScore(post, context) {
    const id = String(post.id);
    const authorId = String(post.user_id || "");
    const ageHours = getAgeInHours(post);

    const reactions = context.metrics.reactions.get(id) || 0;
    const comments = context.metrics.comments.get(id) || 0;
    const reposts = context.metrics.reposts.get(id) || 0;

    const postWords = new Set(tokenize(post.content));
    const interestMatches = countMatches(
      postWords,
      context.interestWords
    );

    const creatorFrequency =
      context.creatorCounts.get(authorId) || 1;

    // Recent posts receive a freshness advantage.
    const freshness = 18 / (1 + ageHours / 18);

    // Comments and reposts carry more weight than simple reactions.
    const engagement =
      Math.log1p(reactions) * 2.2 +
      Math.log1p(comments) * 3.2 +
      Math.log1p(reposts) * 4;

    // Posts related to the viewer's professional interests receive a boost.
    const relevance = interestMatches * 1.8;

    // Give less frequently represented creators more opportunity.
    const creatorDiscovery = 5 / creatorFrequency;

    // Previously displayed posts receive a modest penalty, not exclusion.
    const repeatPenalty = context.seenPosts.has(id) ? 8 : 0;

    return freshness +
      engagement +
      relevance +
      creatorDiscovery -
      repeatPenalty;
  }

  function diversifyPosts(scoredPosts) {
    const remaining = [...scoredPosts];
    const selected = [];
    let previousAuthor = null;
    let consecutiveCount = 0;

    while (remaining.length) {
      let chosenIndex = 0;

      if (consecutiveCount >= 2) {
        const alternativeIndex = remaining.findIndex(item =>
          String(item.post.user_id || "") !== previousAuthor
        );

        if (alternativeIndex !== -1) {
          chosenIndex = alternativeIndex;
        }
      }

      const chosen = remaining.splice(chosenIndex, 1)[0];
      const author = String(chosen.post.user_id || "");

      if (author === previousAuthor) {
        consecutiveCount++;
      } else {
        previousAuthor = author;
        consecutiveCount = 1;
      }

      selected.push(chosen.post);
    }

    return selected;
  }

  async function rankPosts(posts) {
    if (!Array.isArray(posts) || posts.length < 2) {
      return posts || [];
    }

    const sb = getSupabase();
    const user = getCurrentUser();

    if (!sb || !user || !user.id) {
      return posts;
    }

    try {
      const postIds = posts
        .filter(post => post && post.id)
        .map(post => String(post.id));

      const authorCounts = new Map();

      posts.forEach(post => {
        const authorId = String(post.user_id || "");
        authorCounts.set(
          authorId,
          (authorCounts.get(authorId) || 0) + 1
        );
      });

      const [metrics, interestWords] = await Promise.all([
        getEngagement(postIds, sb),
        getInterestWords(sb, user)
      ]);

      const context = {
        metrics,
        interestWords,
        creatorCounts: authorCounts,
        seenPosts: getSeenPosts(user.id)
      };

      const scoredPosts = posts.map(post => ({
        post,
        score: calculateScore(post, context)
      }));

      scoredPosts.sort((a, b) => b.score - a.score);

      return diversifyPosts(scoredPosts);
    } catch (error) {
      console.warn("Feed ranking skipped; showing original feed.", error);
      return posts;
    }
  }

  // Preserve the existing feed renderer and all its interactions.
  network.renderPostCollection = async function(posts, feed) {
    let finalPosts = posts || [];

    if (this.__mfRankingActive && Array.isArray(finalPosts)) {
      finalPosts = await rankPosts(finalPosts);
    }

    const result = await originalRenderPostCollection.call(
      this,
      finalPosts,
      feed
    );

    if (this.__mfRankingActive) {
      const user = getCurrentUser();

      if (user && user.id) {
        saveSeenPosts(user.id, finalPosts);
      }
    }

    return result;
  };

  // Keep the existing Home Feed loading process intact.
  network.loadFeed = async function(...args) {
    this.__mfRankingActive = true;

    try {
      return await originalLoadFeed.apply(this, args);
    } finally {
      this.__mfRankingActive = false;
    }
  };

  network.__feedIntelligenceInstalled = true;

  console.log("MarketFlow Feed Intelligence installed.");
})();