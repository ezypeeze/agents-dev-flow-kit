---
name: dependencies
description: Check a package in its registry today before adding it, and prefer what already exists. Use whenever adding or proposing an npm, bun, NuGet, Expo or other package, or editing package.json, *.csproj, Directory.Packages.props, bun.lock or another manifest to add one.
---

# Adding a dependency

- First prefer the standard library, the platform or a dependency the repo already has.
- Before adding any package, check it today in its registry or on the web: `npm view <pkg> version deprecated time.modified` (also valid for bun), the NuGet page, or the registry of the ecosystem in use.
- Pick the best currently maintained option compatible with the repo's SDK and runtime. Never propose a deprecated package, or one without a recent release, unless there is no alternative.
- State the version and the last release date next to every option you present.
