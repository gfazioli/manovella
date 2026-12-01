import Link from 'next/link';
import { CopyButton } from './CopyButton';

/** The hero: the logo, the claim, the install commands and the docs. */
export function Hero() {
  return (
    <header className="hero" id="top">
      <img
        className="logo"
        src="/logo-256.png"
        srcSet="/logo-256.png 1x, /logo-512.png 2x"
        width={128}
        height={128}
        alt="Manovella: a 1920s movie camera with two film reels and a violet hand crank"
      />
      <p className="eyebrow">Manovella</p>
      <h1>
        Product films,
        <br />
        written as code
      </h1>
      <p className="lede">
        A plugin for Claude Code, Codex, Copilot CLI and Gemini CLI that makes promo, launch,
        release and tutorial films of your product, on your own machine. Every frame is a pure
        function of time, with real motion blur, loops exact to the pixel and your UI as vector.
      </p>
      <div className="actions">
        <div className="install" role="group" aria-label="Install commands">
          <pre>
            <code id="install-cmd">
              <span className="p">$</span>
              {' claude plugin marketplace add gfazioli/manovella\n'}
              <span className="p">$</span>
              {' claude plugin install manovella@manovella'}
            </code>
          </pre>
          <CopyButton />
        </div>
        <Link className="btn" href="/docs">
          Read the docs
        </Link>
      </div>
      <ul className="meta">
        <li>Free and MIT-licensed</li>
        <li>macOS, Linux and Windows</li>
        <li>Renders on your machine</li>
        <li>For Claude Code and other agents</li>
        <li data-stars-item="" hidden>
          <a href="https://github.com/gfazioli/manovella/stargazers">
            <span aria-hidden="true">★</span> <span data-stars=""></span> on GitHub
          </a>
        </li>
      </ul>
      <a
        className="ph"
        id="ph"
        data-post-id=""
        href="https://www.producthunt.com/@gfazioli"
        target="_blank"
        rel="noopener noreferrer"
        hidden
      >
        <img alt="Manovella on Product Hunt" width={250} height={54} />
      </a>
    </header>
  );
}
