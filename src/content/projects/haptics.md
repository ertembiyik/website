---
title: Haptics
year: "2024"
summary: Real-time touch between friends, with ripples and sketches
links:
  - label: App Store
    url: https://apps.apple.com/us/app/haptics-send-love-to-friends/id6503260004
  - label: GitHub
    url: https://github.com/ertembiyik/Haptics
  - label: Spotted in Prod
    url: https://www.spottedinprod.com/blog/haptics-goes-open-source
  - label: X
    url: https://x.com/hapticshq
icon: ../../assets/icons/haptics.png
order: 10
---

When you tap your screen, your friend feels it and sees a ripple in the same spot on theirs

You can also draw together in real time. To keep it smooth, we cache long strokes as images with Core Graphics and only redraw the area around your fingertip. Before sending each stroke, we drop points that barely affect its shape

We used Metal to make sketches dissolve into particles and SpriteKit to make it rain emoji

[Ilia](https://iamnalimov.com/) and I built Haptics together. It’s now open source, and we wrote about it in the [Spotted in Prod article](https://www.spottedinprod.com/blog/haptics-goes-open-source)
