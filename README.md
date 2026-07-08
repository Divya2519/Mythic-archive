# Mythic Archive
Mythic Archive is an interactive storytelling web experience that reimagines reading as something explored rather than scrolled past. Visitors enter a dreamy digital library, choose a book from an animated shelf, and watch a signature opening sequence zoom into the cover, flip it open, and turn its pages before dropping them into the story itself. Each chapter unfolds as a full screen scene driven by scroll position, with environment reveals, character entrances, clickable dialogue, and hidden objects to discover. A rune styled progress dial and chapter rail track completion and persist across sessions. The interface supports keyboard navigation, screen reader announcements, reduced motion preferences, and an intro skip option. Built with GSAP and ScrollTrigger for timeline and scroll driven animation, a lightweight vanilla JS store for state, and the Web Audio API for an optional ambient soundscape. The MVP includes one fully playable book, Pride and Prejudice, across three chapters, with two additional titles shown as upcoming additions to the shelf.
## Features
- Cinematic landing page with animated book reveal and day/night theme toggle
- Animated bookshelf with hover tilt, scale, and summary previews
- Timeline based book opening sequence
- Scroll triggered story scenes with character interactions and hidden objects
- Persistent chapter progress with a rune dial tracker
- Optional ambient audio, fully user controlled
- Keyboard navigation, screen reader support, and reduced motion handling
## Tech Stack
- HTML, CSS, and vanilla JavaScript
- GSAP with ScrollTrigger for animation
- Howler.js for audio (Web Audio API used for the built in ambient pad)
- LocalStorage for progress persistence
## Project Structure
index.html   Markup and structure
styles.css   All styling
script.js    Application logic
README.md    Project documentation
