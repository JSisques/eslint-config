# Changelog

## [2.0.0](https://github.com/JSisques/eslint-config/compare/v1.1.0...v2.0.0) (2026-12-24)


### ⚠ BREAKING CHANGES

* **ddd:** require the path alias instead of parent imports ([#63](https://github.com/JSisques/eslint-config/issues/63))

### Features

* **ddd:** require the path alias instead of parent imports ([#63](https://github.com/JSisques/eslint-config/issues/63)) ([d70944d](https://github.com/JSisques/eslint-config/commit/d70944dce6654ff240ec5d423bd04f0b26321f18))
* **nestjs:** detect the query bus of nestjs-kit on the write side ([#64](https://github.com/JSisques/eslint-config/issues/64)) ([be4efae](https://github.com/JSisques/eslint-config/commit/be4efae9ea62daf43e2ca1ba9e5173ef29377637))

## [1.1.0](https://github.com/JSisques/eslint-config/compare/v1.0.0...v1.1.0) (2026-12-24)


### Features

* **nestjs:** accept the query handler contract of ddd-kit ([#58](https://github.com/JSisques/eslint-config/issues/58)) ([276831b](https://github.com/JSisques/eslint-config/commit/276831b39a2957c83a2f1b6ded77383b2f3414f7))

## [1.0.0](https://github.com/JSisques/eslint-config/compare/v0.4.1...v1.0.0) (2026-12-23)


### ⚠ BREAKING CHANGES

* **ddd:** move the frontend API client to infrastructure/api ([#54](https://github.com/JSisques/eslint-config/issues/54))

### Features

* **ddd:** add a folder for shared GraphQL fragments ([#57](https://github.com/JSisques/eslint-config/issues/57)) ([fd68eee](https://github.com/JSisques/eslint-config/commit/fd68eee5076236d97b45db07481d587f59414466))
* **ddd:** move the frontend API client to infrastructure/api ([#54](https://github.com/JSisques/eslint-config/issues/54)) ([1f806e9](https://github.com/JSisques/eslint-config/commit/1f806e9e724af33671a17fcb44af5e7c9ab8bd6e))

## [0.4.1](https://github.com/JSisques/eslint-config/compare/v0.4.0...v0.4.1) (2026-12-23)


### Bug Fixes

* **ddd:** find packages installed only in a workspace app ([#51](https://github.com/JSisques/eslint-config/issues/51)) ([0971125](https://github.com/JSisques/eslint-config/commit/09711251645f462bfa7ce2aa8a82254ee5da2af0))

## [0.4.0](https://github.com/JSisques/eslint-config/compare/v0.3.0...v0.4.0) (2026-12-22)


### Features

* **ddd:** library layout enforces only the layer skeleton ([#32](https://github.com/JSisques/eslint-config/issues/32)) ([fd6c49a](https://github.com/JSisques/eslint-config/commit/fd6c49a2c4f2f5d0a7b7ad7dee6da796e633e53a))

## [0.3.0](https://github.com/JSisques/eslint-config/compare/v0.2.0...v0.3.0) (2026-12-20)


### Features

* add severity option ('error' default, 'warn' opt-in) to all entry points ([#29](https://github.com/JSisques/eslint-config/issues/29)) ([298a268](https://github.com/JSisques/eslint-config/commit/298a26897b7f4ddd03fe874e44628dc07a5b96bc))


### Bug Fixes

* **ddd:** allow a derived type in constants files ([#27](https://github.com/JSisques/eslint-config/issues/27)) ([b83ea11](https://github.com/JSisques/eslint-config/commit/b83ea11b0c343f97e2f0104abf08083df796d133))
* **ddd:** resolve NodeNext .js imports in independent-modules ([#25](https://github.com/JSisques/eslint-config/issues/25)) ([b203e0a](https://github.com/JSisques/eslint-config/commit/b203e0a4137ea6dae37b78a2da05d77f947f4f99))

## [0.2.0](https://github.com/JSisques/eslint-config/compare/v0.1.0...v0.2.0) (2026-12-09)


### Features

* **ddd:** support library layout and multiple driving layers ([#21](https://github.com/JSisques/eslint-config/issues/21)) ([b6eecd4](https://github.com/JSisques/eslint-config/commit/b6eecd46b58d3c69a0b286f5107219d6d7e10887))

## 0.1.0 (2026-12-02)


### Features

* add astro entry point ([#15](https://github.com/JSisques/eslint-config/issues/15)) ([862eeaf](https://github.com/JSisques/eslint-config/commit/862eeaf65cc8ad10308797dbc3da60502195a052))
* add base entry point with typescript-eslint and interface naming rules ([#4](https://github.com/JSisques/eslint-config/issues/4)) ([4cf1720](https://github.com/JSisques/eslint-config/commit/4cf172062d9cd67b38d656e517a3c2ad6a006f02))
* add custom ddd rules ([#10](https://github.com/JSisques/eslint-config/issues/10)) ([07566fc](https://github.com/JSisques/eslint-config/commit/07566fc6d8a254682a6475dd8d4d04873ca83fa2))
* add ddd entry point with folder structure rules ([#7](https://github.com/JSisques/eslint-config/issues/7)) ([7e0c644](https://github.com/JSisques/eslint-config/commit/7e0c644c15d8631f6aee1535afdecae14396fb98))
* add ddd file content rules ([#9](https://github.com/JSisques/eslint-config/issues/9)) ([e167c3e](https://github.com/JSisques/eslint-config/commit/e167c3ed8d47ecf7578977541cb9cb72d77ba73c))
* add ddd import rules ([#8](https://github.com/JSisques/eslint-config/issues/8)) ([aa3ea70](https://github.com/JSisques/eslint-config/commit/aa3ea702479096552384969b082573a007f7bf8e))
* add ddd presentation rules ([#11](https://github.com/JSisques/eslint-config/issues/11)) ([6bbba79](https://github.com/JSisques/eslint-config/commit/6bbba795198e21aab54d4dc4e3791754342831dd))
* add nestjs entry point ([#12](https://github.com/JSisques/eslint-config/issues/12)) ([2b1a435](https://github.com/JSisques/eslint-config/commit/2b1a435dc696b07658e6fc18bba3b32c6e511d1d))
* add nextjs entry point ([#14](https://github.com/JSisques/eslint-config/issues/14)) ([ff79e64](https://github.com/JSisques/eslint-config/commit/ff79e64b782c21d5aa57e3f13aa3620931eb0bc5))
* add react entry point ([#13](https://github.com/JSisques/eslint-config/issues/13)) ([86eada2](https://github.com/JSisques/eslint-config/commit/86eada28f378670867e6847e84bf4e1bbc854ce9))
