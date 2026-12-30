# Changelog

## [5.0.0](https://github.com/JSisques/eslint-config/compare/v4.1.0...v5.0.0) (2026-12-30)


### ⚠ BREAKING CHANGES

* **ddd:** it needs @jsisques/ddd-kit 0.10.0 or later. An event with a constructor or an instance property, or that extends `DomainEvent` without the type of its data, gets new lint errors: delete the constructor, declare the data with `DomainEvent<TData>` (`DomainEvent<undefined>` without data) and call `this.record(NoteUpdatedEvent, data)`. Remove `jsisques/aggregate-type-from-class` from your own config if you name it. `severity: 'warn'` downgrades the rules while migrating.
* **ddd:** an aggregate file that declares an interface or type other than `I{Name}Props` gets new lint errors. Derive it from the props where it is used, for example `Partial<Pick<INoteProps, 'title'>>`. `severity: 'warn'` downgrades the rule while migrating.

### Features

* **ddd:** accept a type as the input of a command or a query ([#119](https://github.com/JSisques/eslint-config/issues/119)) ([5b58fcf](https://github.com/JSisques/eslint-config/commit/5b58fcf8cb26d864ac9d6738595cb67168a70dfc))
* **ddd:** accept only the props as a type declared in an aggregate ([#117](https://github.com/JSisques/eslint-config/issues/117)) ([d8052ae](https://github.com/JSisques/eslint-config/commit/d8052aeb4c8dc14c7f47533387c6cf1c702a001f))
* **ddd:** check the events that ddd-kit builds with record ([#120](https://github.com/JSisques/eslint-config/issues/120)) ([8c7474d](https://github.com/JSisques/eslint-config/commit/8c7474dba019795cdc2fa2df33f4c0c2626df6ef))

## [4.1.0](https://github.com/JSisques/eslint-config/compare/v4.0.0...v4.1.0) (2026-12-30)


### Features

* **ddd:** allow local variables in the constructor of a command ([#112](https://github.com/JSisques/eslint-config/issues/112)) ([6678daf](https://github.com/JSisques/eslint-config/commit/6678dafd48477a978cf7b372e07fe1b555ebccab))

## [4.0.0](https://github.com/JSisques/eslint-config/compare/v3.3.0...v4.0.0) (2026-12-27)


### ⚠ BREAKING CHANGES

* **nestjs:** modules that list their classes inside `@Module`, or that use other names for their constants, get new lint errors. Move each group to a constant of the file with a name of NEST-4. `severity: 'warn'` downgrades the rule while migrating.

### Features

* **nestjs:** require the groups of a module as constants ([#109](https://github.com/JSisques/eslint-config/issues/109)) ([5a93bfc](https://github.com/JSisques/eslint-config/commit/5a93bfc0d77b4ca5c1978a49ba25aacb2014c180))

## [3.3.0](https://github.com/JSisques/eslint-config/compare/v3.2.0...v3.3.0) (2026-12-26)


### Features

* **ddd:** allow tRPC, and controllers in gRPC ([#106](https://github.com/JSisques/eslint-config/issues/106)) ([8010082](https://github.com/JSisques/eslint-config/commit/8010082115599ebdc24f037a49f2d800ecfb4dc3))

## [3.2.0](https://github.com/JSisques/eslint-config/compare/v3.1.0...v3.2.0) (2026-12-26)


### Features

* **ddd:** check that the result of a command has an id and no model ([#94](https://github.com/JSisques/eslint-config/issues/94)) ([a7745c4](https://github.com/JSisques/eslint-config/commit/a7745c4a53d7cb2688af540f4b9043201ed1cdfd))
* **ddd:** check the name of a MikroORM entity and take its table from it ([#100](https://github.com/JSisques/eslint-config/issues/100)) ([b248803](https://github.com/JSisques/eslint-config/commit/b2488037d4fa2b2a714e14a1fa5ca0cc9a8af5c6))
* **ddd:** check the names of a builder and its factory, and keep the factory stateless ([#96](https://github.com/JSisques/eslint-config/issues/96)) ([593ab5b](https://github.com/JSisques/eslint-config/commit/593ab5b3ffe9be348a62b237d614893285c0a785)), refs [#88](https://github.com/JSisques/eslint-config/issues/88)
* **ddd:** let a spec and a story import the main file of their folder ([#103](https://github.com/JSisques/eslint-config/issues/103)) ([102868c](https://github.com/JSisques/eslint-config/commit/102868c6ae6b95884a4aa18076697edbe43cbf60))
* **ddd:** require the name of the class and EVENT_NAME in domain events ([#95](https://github.com/JSisques/eslint-config/issues/95)) ([3206caa](https://github.com/JSisques/eslint-config/commit/3206caa57599848fd79200f9be6cd08494a21bc0))
* **ddd:** take the exported names of every DDD file from the name of the file ([#99](https://github.com/JSisques/eslint-config/issues/99)) ([16c74c7](https://github.com/JSisques/eslint-config/commit/16c74c759523f6f88b125d0451739a1f6dfda91a))
* **ddd:** take the exported names of presentation from the name of the file ([#97](https://github.com/JSisques/eslint-config/issues/97)) ([e49f4ce](https://github.com/JSisques/eslint-config/commit/e49f4ce6a602c6c86fcf0f4074adff8db3d577c4))
* **frontend:** organise a frontend by contexts, without the layers of DDD ([#104](https://github.com/JSisques/eslint-config/issues/104)) ([2a630e1](https://github.com/JSisques/eslint-config/commit/2a630e1378c8bc117c5fe43a0b52c81f7efb842e))

## [3.1.0](https://github.com/JSisques/eslint-config/compare/v3.0.0...v3.1.0) (2026-12-25)


### Features

* **ddd:** require the class of a value object to be named {Name}ValueObject ([#86](https://github.com/JSisques/eslint-config/issues/86)) ([e10e316](https://github.com/JSisques/eslint-config/commit/e10e31698706ac60be3b7f7dba80723d9c6477e0))

## [3.0.0](https://github.com/JSisques/eslint-config/compare/v2.0.0...v3.0.0) (2026-12-24)


### ⚠ BREAKING CHANGES

* **ddd:** existing value objects with unnamed or external limits get new lint errors. Move each limit to `static readonly` in its class. `severity: 'warn'` downgrades the rules while migrating.

### Features

* **ddd:** check that the limits of a value object live in it ([#82](https://github.com/JSisques/eslint-config/issues/82)) ([536607e](https://github.com/JSisques/eslint-config/commit/536607ec5bcb9792e514f60a7e563a4fc8fa7408))
* **ddd:** check that use case names start with an entity of the context ([#83](https://github.com/JSisques/eslint-config/issues/83)) ([77475bf](https://github.com/JSisques/eslint-config/commit/77475bfb5cd3191329cddd6e7063a325c523cefb))
* **ddd:** check what a DTO holds and require response DTOs in REST and MCP ([#84](https://github.com/JSisques/eslint-config/issues/84)) ([7a80938](https://github.com/JSisques/eslint-config/commit/7a80938b369199cf30b21c1c5114dd73317c4cc3))
* **ddd:** enforce aggregate builders and value object brands ([#68](https://github.com/JSisques/eslint-config/issues/68)) ([5618c80](https://github.com/JSisques/eslint-config/commit/5618c80f4de66eeb0dd4c239bae990bd087cfcd1))
* **ddd:** enforce the shape of events and the name of the aggregate class ([#78](https://github.com/JSisques/eslint-config/issues/78)) ([6796cde](https://github.com/JSisques/eslint-config/commit/6796cde07824663945682a49eaf5b01e7f3d4b5b))
* **ddd:** give integration event contracts a folder and check them ([#81](https://github.com/JSisques/eslint-config/issues/81)) ([23db22d](https://github.com/JSisques/eslint-config/commit/23db22d03be2cc4e6a68657c8dd628573a38a158))
* **ddd:** let value objects of a single value take it directly ([#72](https://github.com/JSisques/eslint-config/issues/72)) ([efa38c8](https://github.com/JSisques/eslint-config/commit/efa38c894a9e5f1a2fed7ba580fe5326347b4bb1))
* **ddd:** require value objects in the fields of a command ([#73](https://github.com/JSisques/eslint-config/issues/73)) ([5d08399](https://github.com/JSisques/eslint-config/commit/5d08399b7700c04f5a527986eaf22fcfb9fb9bc5))


### Bug Fixes

* **ddd:** allow local variables in handlers ([#67](https://github.com/JSisques/eslint-config/issues/67)) ([90de8d2](https://github.com/JSisques/eslint-config/commit/90de8d225aea34dada728d018e025c01c08b2708))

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
