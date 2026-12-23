// Emulators plugin for lwnchr: the emulators Settings → Emulators and "Run with" offer, with their arguments and, when
// installed, where they are. Looks at file names only; never contacts the network.
/* global lwnchr */

// args: what comes before and after the ROM. bin: program names on Linux. flatpak: the app id. sealed: that Flatpak
// can't read the user's files by itself, so it is started with read access to them.
// win: usual places under Program Files (or a full path). mac: the .app's name, when it isn't the emulator's.
const EMULATORS = [
  { id: 'dolphin', name: 'Dolphin', args: '-b -e "{rom}"', bin: ['dolphin-emu'], flatpak: 'org.DolphinEmu.dolphin-emu', win: ['Dolphin-x64\\Dolphin.exe', 'Dolphin\\Dolphin.exe'] },
  { id: 'pcsx2', name: 'PCSX2', args: '-batch -- "{rom}"', bin: ['pcsx2-qt', 'pcsx2'], flatpak: 'net.pcsx2.PCSX2', sealed: true, win: ['PCSX2\\pcsx2-qt.exe'] },
  { id: 'duckstation', name: 'DuckStation', args: '-batch "{rom}"', bin: ['duckstation-qt', 'duckstation'], flatpak: 'org.duckstation.DuckStation', sealed: true, win: ['DuckStation\\duckstation-qt-x64-ReleaseLTCG.exe'] },
  { id: 'ppsspp', name: 'PPSSPP', args: '"{rom}"', bin: ['PPSSPPSDL', 'PPSSPPQt', 'ppsspp'], flatpak: 'org.ppsspp.PPSSPP', win: ['PPSSPP\\PPSSPPWindows64.exe'], mac: 'PPSSPPSDL' },
  { id: 'rpcs3', name: 'RPCS3', args: '--no-gui "{rom}"', bin: ['rpcs3'], flatpak: 'net.rpcs3.RPCS3', win: ['RPCS3\\rpcs3.exe'] },
  { id: 'cemu', name: 'Cemu', args: '-g "{rom}"', bin: ['Cemu', 'cemu'], flatpak: 'info.cemu.Cemu', win: ['Cemu\\Cemu.exe'] },
  { id: 'ryujinx', name: 'Ryujinx', args: '"{rom}"', bin: ['Ryujinx', 'ryujinx'], flatpak: 'io.github.ryubing.Ryujinx', win: ['Ryujinx\\Ryujinx.exe'] },
  { id: 'azahar', name: 'Azahar', args: '"{rom}"', bin: ['azahar'], flatpak: 'org.azahar_emu.Azahar', win: ['Azahar\\azahar.exe'] },
  { id: 'melonds', name: 'melonDS', args: '"{rom}"', bin: ['melonDS'], flatpak: 'net.kuribo64.melonDS', win: ['melonDS\\melonDS.exe'] },
  { id: 'mgba', name: 'mGBA', args: '"{rom}"', bin: ['mgba-qt', 'mgba'], flatpak: 'io.mgba.mGBA', win: ['mGBA\\mGBA.exe'] },
  { id: 'snes9x', name: 'Snes9x', args: '"{rom}"', bin: ['snes9x-gtk', 'snes9x'], flatpak: 'com.snes9x.Snes9x', win: ['Snes9x\\snes9x-x64.exe'] },
  { id: 'rmg', name: "Rosalie's Mupen GUI", args: '"{rom}"', bin: ['RMG'], flatpak: 'com.github.Rosalie241.RMG', sealed: true, win: ['RMG\\RMG.exe'], mac: 'RMG' },
  { id: 'flycast', name: 'Flycast', args: '"{rom}"', bin: ['flycast'], flatpak: 'org.flycast.Flycast', win: ['Flycast\\flycast.exe'] },
  { id: 'xemu', name: 'xemu', args: '-dvd_path "{rom}"', bin: ['xemu'], flatpak: 'app.xemu.xemu', win: ['xemu\\xemu.exe'] },
  { id: 'ares', name: 'ares', args: '"{rom}"', bin: ['ares'], flatpak: 'dev.ares.ares', win: ['ares\\ares.exe'] },
  { id: 'dosbox', name: 'DOSBox Staging', args: '"{rom}"', bin: ['dosbox-staging', 'dosbox'], flatpak: 'io.github.dosbox-staging', win: ['DOSBox Staging\\dosbox.exe'] },
];
const RETROARCH = { id: 'retroarch', name: 'RetroArch', args: '-L "/path/to/core" "{rom}"', bin: ['retroarch'], flatpak: 'org.libretro.RetroArch', win: ['C:\\RetroArch-Win64\\retroarch.exe', 'RetroArch-Win64\\retroarch.exe', 'RetroArch\\retroarch.exe'] };

const first = async (ctx, paths) => (await Promise.all(paths.map(async p => await ctx.fs.exists(p) && p))).find(Boolean);

// Where an emulator is on this computer: { path, args }, or null.
async function find(ctx, e, appImages) {
  if (ctx.platform === 'windows') {
    const path = await first(ctx, e.win.map(p => /^[A-Z]:/.test(p) ? p : `C:\\Program Files\\${p}`));
    return path ? { path, args: e.args } : null;
  }
  if (ctx.platform === 'macos') {
    for (const dir of ['/Applications', `${ctx.home}/Applications`]) {
      const bin = `${dir}/${e.mac || e.name}.app/Contents/MacOS`, [program] = await ctx.fs.list(bin);
      if (program) return { path: `${bin}/${program}`, args: e.args };
    }
    return null;
  }
  const path = await first(ctx, ['/usr/bin', '/usr/local/bin', '/usr/games', `${ctx.home}/.local/bin`].flatMap(d => e.bin.map(b => `${d}/${b}`)));
  if (path) return { path, args: e.args };
  if (await first(ctx, ['/var/lib/flatpak', `${ctx.home}/.local/share/flatpak`].map(d => `${d}/app/${e.flatpak}`))) {
    return { path: 'flatpak', args: `run ${e.sealed ? '--filesystem=host:ro ' : ''}${e.flatpak} ${e.args}` };
  }
  const image = appImages.find(f => e.bin.some(b => f.toLowerCase().startsWith(b.toLowerCase())));
  return image ? { path: `${ctx.home}/Applications/${image}`, args: e.args } : null;
}

// RetroArch's installed cores, each an emulator of its own.
async function cores(ctx, at) {
  const dirs = ctx.platform === 'windows' ? [at.path.replace(/[^\\]+$/, 'cores')]
    : ctx.platform === 'macos' ? [`${ctx.home}/Library/Application Support/RetroArch/cores`]
    : at.path === 'flatpak' ? [`${ctx.home}/.var/app/${RETROARCH.flatpak}/config/retroarch/cores`]
    : [`${ctx.home}/.config/retroarch/cores`, '/usr/lib/libretro', '/usr/lib64/libretro', '/usr/lib/x86_64-linux-gnu/libretro'];
  const found = new Map(); // a core in two folders is listed once
  for (const dir of dirs) {
    for (const f of await ctx.fs.list(dir)) {
      const core = /^(.+)_libretro\.(so|dll|dylib)$/.exec(f)?.[1];
      if (core && !found.has(core)) found.set(core, ctx.join(dir, f));
    }
  }
  return [...found].sort().map(([core, file]) => ({ id: `retroarch-${core}`, name: `RetroArch: ${core.replace(/_/g, ' ')}`, path: at.path, args: at.args.replace('/path/to/core', () => file) }));
}

lwnchr.register({
  async emulators(ctx) {
    const appImages = ctx.platform === 'linux' ? (await ctx.fs.list(`${ctx.home}/Applications`)).filter(f => /\.appimage$/i.test(f)) : [];
    const list = await Promise.all(EMULATORS.map(async e => ({ id: e.id, name: e.name, args: e.args, ...await find(ctx, e, appImages) })));
    const at = await find(ctx, RETROARCH, appImages);
    // Without a core RetroArch can't start a game: the user fills it in.
    return [{ id: RETROARCH.id, name: RETROARCH.name, args: RETROARCH.args, ...at, needsSetup: true }, ...(at ? await cores(ctx, at) : []), ...list];
  },
});
