import Link from 'next/link';

/** Install and requirements. */
export function Install() {
  return (
    <section id="install" className="band" aria-labelledby="install-h">
      <h2 id="install-h" data-reveal="rise">
        Install and requirements
      </h2>
      <div className="two" data-scope="" data-stagger="">
        <div data-reveal="rise">
          <h3>Install</h3>
          <pre className="block">
            <code>
              {
                'claude plugin marketplace add gfazioli/manovella\nclaude plugin install manovella@manovella'
              }
            </code>
          </pre>
          <p>
            To update by hand: <code>claude plugin marketplace update manovella</code>, then{' '}
            <code>claude plugin update manovella@manovella</code>. Or declare it in{' '}
            <code>~/.claude/settings.json</code> (merged into what is there) and Claude Code keeps
            the plugin current:{' '}
            <code>
              {'{'} "extraKnownMarketplaces": {'{'} "manovella": {'{'} "source": {'{'} "source":
              "github", "repo": "gfazioli/manovella" {'}'}, "autoUpdate": true {'}'} {'}'} {'}'}
            </code>
            .
          </p>
          <p>
            Codex CLI and GitHub Copilot CLI install it from the same marketplace, and Gemini CLI as
            an extension:{' '}
            <code>gemini extensions install https://github.com/gfazioli/manovella</code>. See{' '}
            <Link href="/docs#agents">Other coding agents</Link>.
          </p>
          <p>
            Then ask: <em>"a 15 s promo loop of acme.app, 16:9 and 9:16, with our music"</em>, or
            open <code>/manovella:studio</code>. The <Link href="/docs">docs</Link> take it from
            there.
          </p>
        </div>
        <div data-reveal="rise">
          <h3>Requirements</h3>
          <ul className="req">
            <li>
              <b>macOS on Apple Silicon</b>, or{' '}
              <Link href="/docs#other-systems">Linux and Windows</Link>, with Claude Code, Codex,
              Copilot CLI or Gemini CLI.
            </li>
            <li>
              <b>Node</b> (tested with 24.3), <b>ffmpeg</b> (tested with 9.0.2) and{' '}
              <b>Google Chrome</b>, which the renderer drives through <code>playwright-core</code>{' '}
              installed in each film's work folder: nothing else is downloaded. With Homebrew:{' '}
              <code>brew install node ffmpeg</code>.
            </li>
            <li>
              <b>Xcode Command Line Tools</b> (<code>swiftc</code>), optional: for the Studio's own
              window and the chip's thermometer. Without them the Studio opens in a Chrome app
              window, and renders are held on macOS's thermal state.
            </li>
            <li>
              <b>Blender, optional</b> (4.2 LTS or later): only to make a 3D model ready for a film
              or to render a hero shot. A model that is already a GLB without Draco or meshopt
              compression needs none: three.js is in the kit. A compressed one, or any other format,
              goes through Blender.
            </li>
            <li>
              <b>Voices, optional</b>: Python 3.13 on a Mac (3.12 elsewhere) and a one-time voice
              setup. Without them a film speaks with a macOS voice, or not at all.
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
