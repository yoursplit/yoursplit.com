<script lang="ts">
  import Prose from '#lib/components/prose.svelte';
</script>

<svelte:head>
  <title>Privacy · YourSplit</title>
  <meta
    name="description"
    content="What YourSplit keeps about you, what is public, and how to delete it."
  />
  <meta property="og:title" content="Privacy · YourSplit" />
  <meta
    property="og:description"
    content="What YourSplit keeps about you, what is public, and how to delete it."
  />
</svelte:head>

<Prose title="Privacy" updated="December 2026">
  <h2>What we keep</h2>
  <p>
    You sign in with Google. We keep your name and email address and discard your Google profile
    picture. We keep your username, character, accent colour, the splits you make, the split you
    follow and your saved splits.
  </p>

  <h2>What is public</h2>
  <p>
    The splits you create, your username, name and character are public. Your email address and list
    of saved splits are private.
  </p>

  <h2>Cookies</h2>
  <p>
    We set only the cookies that keep you signed in. No ads, no tracking, and we never sell your
    data.
  </p>

  <h2>Deleting</h2>
  <p>
    You can delete your account from the <a href="/account">Account</a> page. Everything that
    belongs to it, your splits included, is deleted with it. Forks other people made of your splits
    stay theirs, without the credit to you.
  </p>

  <h2>Contact</h2>
  <p>
    YourSplit is open source. For questions, or to report a problem, open an issue on
    <a href="https://github.com/yoursplit/yoursplit.com">GitHub</a>.
  </p>
</Prose>
