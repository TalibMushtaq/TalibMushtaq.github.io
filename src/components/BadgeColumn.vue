<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import ScriptT from './ScriptT.vue'
import ThemeToggle from './ThemeToggle.vue'

// Port of the reference BadgeColumn (micahlt/Column2.vue): a static monogram layer,
// a rotating ring of type, and an avatar that swaps in on hover. The reference's
// lettering is hand-drawn paths, so the ring is rebuilt as real text on a circular
// path — that keeps every glyph and separator dot on the same curve.
// The avatar is served from public/avatar.webp instead of GitHub's CDN so the swap
// cannot be left blank by a blocked request or a slow third-party fetch.
const avatarUrl = '/avatar.webp'

const RING_RADIUS = 78
const RING_TEXT = 'TALIB MUSHTAQ · FULL-STACK DEVELOPER · '

const front = ref(true)
// One-shot peek: after the entrance animation settles, the photo pops in over the
// 𝓣 and shrinks away again, hinting that it is sitting underneath.
const peeking = ref(false)
let peekTimer

function endPeek(event) {
  // Scoped styles rename keyframes (`avatar-peek-<hash>`), so match the prefix.
  if (
    event.target?.classList.contains('avatar') &&
    event.animationName.startsWith('avatar-peek')
  ) {
    peeking.value = false
  }
}
const ringTextEl = ref(null)
const measureEl = ref(null)

function flip() {
  // A manual flip cancels the load-time peek, otherwise leaving the badge would
  // replay it because the one-shot class was still set.
  peeking.value = false
  front.value = !front.value
}

// Pointer events carry the input type, so compatibility mouse events synthesised
// by a tap (which would otherwise flip the badge twice) are ignored here.
function flipOnHover(event) {
  if (event.pointerType !== 'mouse') return
  flip()
}

// Touch screens never fire pointerenter, so the avatar stays hidden there. A tap
// flips the badge instead; on hover-capable pointers the click is ignored so a
// click cannot cancel the hover state.
function flipOnTap() {
  if (window.matchMedia('(hover: hover)').matches) return
  flip()
}

/*
 * Fit the phrase to exactly one lap. Natural text width depends on whichever font
 * actually loads, so the letter-spacing is derived at runtime instead of being
 * hardcoded: without this the string either leaves a gap or runs past its start.
 */
function fitRing() {
  const text = ringTextEl.value
  const measure = measureEl.value
  if (!text || !measure) return

  const circumference = 2 * Math.PI * RING_RADIUS
  const width = measure.getComputedTextLength()
  if (!width) return

  const spacing = (circumference - width) / RING_TEXT.length
  text.style.letterSpacing = `${spacing}px`
}

onMounted(() => {
  fitRing()
  // Web fonts can arrive after mount; re-fit once their metrics are final.
  document.fonts?.ready.then(fitRing)

  // Wait for the badge drop-in (0.8s delay + 0.7s) and the copy stagger, then
  // peek. Reduced-motion users skip it entirely.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!reduceMotion) {
    peekTimer = window.setTimeout(() => {
      peeking.value = true
    }, 1800)
  }
})

onBeforeUnmount(() => {
  window.clearTimeout(peekTimer)
})
</script>

<template>
  <div class="column">
    <ThemeToggle class="change-theme" />

    <div
      :class="{ rotating: true, front, back: !front, peeking }"
      @pointerenter="flipOnHover"
      @pointerleave="flipOnHover"
      @click="flipOnTap"
      @animationend="endPeek"
    >
      <!-- Static monogram layer, revealed again when the avatar is not hovered. -->
      <svg class="static" viewBox="0 0 200 200" aria-label="Talib Mushtaq Dar">
        <!-- 𝓣 mark from the shared component. The 512x512 frame is mostly padding,
             so the box is larger than the visible ink to keep the glyph centred
             inside the ring without touching the lettering. -->
        <ScriptT
          class="monogram"
          aria-hidden="true"
          x="15"
          y="23"
          width="170"
          height="170"
        />
      </svg>

      <!-- Rotating word ring, spinning slowly and pausing while hovered. The
           separators are literal characters inside the phrase, so they sit on the
           same baseline circle as the words. -->
      <svg class="rotate" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <path
            id="badge-ring-path"
            :d="`M100,${100 - RING_RADIUS} a${RING_RADIUS},${RING_RADIUS} 0 1,1 0,${
              RING_RADIUS * 2
            } a${RING_RADIUS},${RING_RADIUS} 0 1,1 0,${-RING_RADIUS * 2}`"
          />
        </defs>

        <text ref="ringTextEl" class="ring-label">
          <textPath href="#badge-ring-path" startOffset="0">
            {{ RING_TEXT }}
          </textPath>
        </text>

        <!-- Invisible copy used only to measure the phrase's natural width. -->
        <text
          ref="measureEl"
          class="ring-label measure"
          x="0"
          y="0"
          aria-hidden="true"
        >
          {{ RING_TEXT }}
        </text>
      </svg>

      <!-- Eager, local and sized so the hover swap never flashes an empty frame. -->
      <img
        class="avatar"
        :src="avatarUrl"
        alt="Talib Mushtaq Dar"
        width="400"
        height="400"
        decoding="async"
      />
    </div>
  </div>
</template>

<style scoped>
/* Layout, sizing and animation timings follow the reference implementation so the
   composition reads the same at every breakpoint. */
.column {
  position: relative;
  display: grid;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background: var(--panel);
}

.change-theme {
  position: absolute;
  top: clamp(1rem, 2vw, 3rem);
  left: clamp(1rem, 2vw, 3rem);
  z-index: 6;
  opacity: 0.25;
  transition: opacity 0.2s;
}

.change-theme:hover {
  opacity: 1;
}

.rotating {
  display: grid;
  grid-template-columns: auto;
  grid-template-rows: auto;
  justify-items: center;
  align-items: center;
  opacity: 0;
  transform: var(--animation-initial);
  animation: var(--animation);
  animation-delay: 0.8s;
  user-select: none;
}

.rotate,
.static {
  grid-row: 1 / 1;
  grid-column: 1 / 1;
  width: 40vh;
  height: 40vh;
  max-width: 60vw;
  max-height: 40vh;
}

.static {
  z-index: 1;
  transform: scale(1.3);
  will-change: scale;
}

.monogram {
  color: var(--on-panel);
}

.rotate {
  z-index: 4;
  transform: rotate(0) scale(1.3);
  transform-origin: center center;
  animation: rotate-intro 2s 1 ease-out, rotate 90s 2s infinite linear;
  will-change: scale;
}

.ring-label {
  fill: var(--on-panel);
  font-family: "Jost", sans-serif;
  font-size: 13px;
  font-weight: 500;
  /* Letter-spacing is written by fitRing(); 0 is only the pre-measurement value. */
  letter-spacing: 0;
}

.measure {
  visibility: hidden;
}

@keyframes rotate {
  0% {
    transform: rotate(0) scale(1.3);
  }
  100% {
    transform: rotate(960deg) scale(1.3);
  }
}

@keyframes rotate-intro {
  0% {
    transform: rotate(0) scale(1.3);
  }
  100% {
    transform: rotate(720deg) scale(1.3);
  }
}

.rotating:hover .rotate {
  animation-play-state: paused;
}

.avatar {
  grid-row: 1 / 1;
  grid-column: 1 / 1;
  z-index: 4;
  /* Square and cropped: the max-width/max-height pair used to squash the photo
     into an ellipse once the image actually loaded. */
  width: min(30vh, 50vw);
  height: auto;
  aspect-ratio: 1;
  object-fit: cover;
  border-radius: 50%;
  opacity: 0;
  transform: scale(0.1);
  transition: 0.3s all;
}

.back .avatar {
  z-index: 5;
  opacity: 1;
  transform: scale(1);
  transform-origin: center center;
}

/*
 * Load-time hint: once the entrance settles the photo swells over the 𝓣, holds
 * for a beat, then shrinks back underneath. Only the front face runs it, so
 * hovering mid-peek hands control to the normal reveal instead of fighting it.
 */
.front.peeking .avatar {
  z-index: 5;
  animation: avatar-peek 2.4s cubic-bezier(0.33, 0.1, 0.2, 1) both;
}

@keyframes avatar-peek {
  0% {
    opacity: 0;
    transform: scale(0.1);
  }
  18% {
    opacity: 1;
    transform: scale(1.12);
  }
  30% {
    opacity: 1;
    transform: scale(1);
  }
  62% {
    opacity: 1;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(0.1);
  }
}

@media (max-width: 900px) {
  .column {
    min-height: 100%;
    height: 40vh;
    /* Home has no nav bar at this width, so reserving nav-height here only pushed
       the scaled badge down and let the ring cross into the dark section. */
    padding-top: 0;
    /* The entrance animation briefly scales above 1; clip that rather than let it
       bleed into the next section. The settled badge still fits inside. */
    overflow: hidden;
  }

  .rotate,
  .static {
    /* Both layers are scaled 1.3x, so 30vh renders as 39vh and stays inside the
       40vh panel with room for the ring's curve. */
    width: 30vh;
    height: 30vh;
  }
}
</style>
