---
title: WordCache
year: "2026"
summary: Free, open-source vocabulary app for every Apple device
links:
  - label: App Store
    url: https://apps.apple.com/app/id6845969538
  - label: wordcache.app
    url: https://wordcache.app
  - label: GitHub
    url: https://github.com/ertembiyik/WordCache
icon: ../../assets/icons/wordcache.png
order: 1
---


You look a word up, and a minute later it's gone. WordCache turns that lookup into a card you see again right before you'd forget it

Type a word or say it, and it's translated on device and saved as a card. Short swipe sessions are scheduled with [FSRS](https://github.com/open-spaced-repetition/swift-fsrs). It works offline with no account and no analytics, syncs through your own iCloud, and runs on iPhone, iPad, Mac and Apple Watch in 15 languages

On a Mac, an optional local MCP server lets agents like Claude Code add words, look them up and record reviews

Technical: SwiftUI, Apple's Translation and Speech frameworks, and Point-Free's [sqlite-data](https://github.com/pointfreeco/sqlite-data) with CloudKit sync, in Tuist modules
