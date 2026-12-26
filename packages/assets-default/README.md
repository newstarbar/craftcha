# @craftcha/assets-default

Original **CC0-1.0** procedural 16×16 pixel-art icon pack, pure-JS PNG codec (`fflate`), and runtime Minecraft `.zip` / `.jar` Resource Pack loader for **Craftcha**.

## Highlights

- **112 original procedural 16×16 pixel-art icons** dedicated under **CC0-1.0** — zero Mojang or Microsoft copyrighted assets
- **Zero native C++ dependencies** — pure TypeScript/JS PNG encoder/decoder and nearest-neighbor scaler
- **Runtime resource pack loader** (`loadMinecraftZipResourcePack`) for optional user-supplied Minecraft `.zip` packs or client `.jar` files

## Install

```bash
pnpm add @craftcha/assets-default
```

## Usage

```ts
import { DefaultPackProvider, loadMinecraftZipResourcePack } from '@craftcha/assets-default';

const defaultPack = new DefaultPackProvider();
const icon = defaultPack.getIconRgba('diamond_pickaxe');

// Or load a user-supplied .zip resource pack at runtime:
// const { provider } = loadMinecraftZipResourcePack(zipBytes, 'my-pack.zip');
```

## License

- Dedicated under **CC0-1.0 Universal** ([LICENSE](./LICENSE)).
- Not an official Minecraft product; not approved by or associated with Mojang AB or Microsoft Corporation.
