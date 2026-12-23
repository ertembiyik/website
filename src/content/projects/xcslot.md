---
title: xcslot
year: "2026"
summary: Reuse Xcode builds across Git worktrees
links:
  - label: GitHub
    url: https://github.com/ertembiyik/xcslot
  - label: Homebrew tap
    url: https://github.com/ertembiyik/homebrew-tap#homebrew-tap
icon: ../../assets/icons/xcslot.svg
order: 2
---

xcslot lets you reuse Xcode builds across Git worktrees

Create a worktree for each coding agent as usual. Just put `xcslot` in front of your `xcodebuild` command and keep the same arguments

xcslot uses [APFS clones](https://developer.apple.com/documentation/foundation/about-apple-file-system#Clones-Reduce-the-Cost-of-Copying) to copy changes into a free build slot. The paths stay the same, so Xcode can reuse the previous build

On [IceCubesApp](https://github.com/Dimillian/IceCubesApp), a warm slot cut the first build in a new worktree [from 85 s to 3.9 s](https://github.com/ertembiyik/xcslot/blob/main/docs/benchmarks.md), about 22× faster

Teams at TON and Pure have since adopted xcslot
