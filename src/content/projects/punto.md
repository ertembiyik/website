---
title: Punto
year: "2025"
summary: Switch text between Latin and Cyrillic without retyping it
links:
  - label: Raycast Store
    url: https://www.raycast.com/red.avtovo/punto
  - label: GitHub
    url: https://github.com/raycast/extensions/tree/main/extensions/punto
icon: ../../assets/icons/punto.png
order: 11
---

If you type `ghbdtn` instead of `привет`, select it and run Punto in Raycast. It fixes the text and switches your keyboard to Russian so you can keep typing

I rewrote the layout switcher in Swift using Apple’s [Carbon framework](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/OSX_Technology_Overview/SystemFrameworks/SystemFrameworks.html#//apple_ref/doc/uid/TP40001067-CH210-BBCFGHBB). Punto now selects the layout directly, even if you’ve disabled the macOS shortcut for switching layouts
