import './HomeScreen.css'

type Mode = 'brd' | 'testcase' | 'architecture' | 'diagram'

interface Props {
  onSelect: (mode: Mode) => void
}

export default function HomeScreen({ onSelect }: Props) {
  return (
    <div className="home">
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="bg-glow bg-glow-3" />

      <div className="home-inner">
        {/* Brand */}
        <div className="home-brand">
          <div className="home-brand-icon">A</div>
          <div>
            <div className="home-brand-name">AI<em>gen</em></div>
            <div className="home-brand-sub">AI Document Generator · Groq × LLaMA 3.3 70B</div>
          </div>
        </div>

        {/* Heading */}
        <div className="home-heading">
          <h1 className="home-title">What would you like to generate?</h1>
          <p className="home-desc">Choose a document type to get started from your meeting transcript</p>
        </div>

        {/* Cards */}
        <div className="home-cards home-cards-4">

          {/* BRD Card */}
          <button className="home-card" onClick={() => onSelect('brd')} type="button">
            <div className="home-card-glow home-card-glow-brd" />
            <div className="home-card-top">
              <div className="home-card-icon home-card-icon-brd">B</div>
              <div className="home-card-arrow">→</div>
            </div>
            <div className="home-card-body">
              <h2 className="home-card-title">BRD Generator</h2>
              <p className="home-card-desc">
                Transform meeting transcripts and stakeholder interviews into
                a structured Business Requirements Document with all 16 sections.
              </p>
            </div>
            <div className="home-card-footer">
              <span className="home-card-tag">Executive summary</span>
              <span className="home-card-tag">Functional requirements</span>
              <span className="home-card-tag">User stories</span>
              <span className="home-card-tag">Roadmap</span>
            </div>
          </button>

          {/* Test Case Card */}
          <button className="home-card" onClick={() => onSelect('testcase')} type="button">
            <div className="home-card-glow home-card-glow-tc" />
            <div className="home-card-top">
              <div className="home-card-icon home-card-icon-tc">TC</div>
              <div className="home-card-arrow">→</div>
            </div>
            <div className="home-card-body">
              <h2 className="home-card-title">Test Case Generator</h2>
              <p className="home-card-desc">
                Generate comprehensive, structured test cases from requirements
                and meeting notes — exported as a formatted Excel workbook.
              </p>
            </div>
            <div className="home-card-footer">
              <span className="home-card-tag home-card-tag-tc">Happy path</span>
              <span className="home-card-tag home-card-tag-tc">Edge cases</span>
              <span className="home-card-tag home-card-tag-tc">Excel export</span>
              <span className="home-card-tag home-card-tag-tc">BVA</span>
            </div>
          </button>

          {/* Architecture Card */}
          <button className="home-card" onClick={() => onSelect('architecture')} type="button">
            <div className="home-card-glow home-card-glow-arch" />
            <div className="home-card-top">
              <div className="home-card-icon home-card-icon-arch">SA</div>
              <div className="home-card-arrow">→</div>
            </div>
            <div className="home-card-body">
              <h2 className="home-card-title">Architecture Document</h2>
              <p className="home-card-desc">
                Generate a detailed solution architecture with layered diagrams,
                component tables, integration maps, and process flows — exported as PPTX.
              </p>
            </div>
            <div className="home-card-footer">
              <span className="home-card-tag home-card-tag-arch">Layered diagram</span>
              <span className="home-card-tag home-card-tag-arch">Process flow</span>
              <span className="home-card-tag home-card-tag-arch">Tech stack</span>
              <span className="home-card-tag home-card-tag-arch">PPTX export</span>
            </div>
          </button>

          {/* Architecture Diagram Card */}
          <button className="home-card" onClick={() => onSelect('diagram')} type="button">
            <div className="home-card-glow home-card-glow-diag" />
            <div className="home-card-top">
              <div className="home-card-icon home-card-icon-diag">AD</div>
              <div className="home-card-arrow">→</div>
            </div>
            <div className="home-card-body">
              <h2 className="home-card-title">Arch Diagram</h2>
              <p className="home-card-desc">
                Generate a visual SVG architecture diagram from a system description
                — exported as a self-contained HTML file ready to share.
              </p>
            </div>
            <div className="home-card-footer">
              <span className="home-card-tag home-card-tag-diag">Column lanes</span>
              <span className="home-card-tag home-card-tag-diag">Flow arrows</span>
              <span className="home-card-tag home-card-tag-diag">HTML export</span>
              <span className="home-card-tag home-card-tag-diag">SVG diagram</span>
            </div>
          </button>

        </div>

        {/* Bottom hint */}
        <p className="home-hint">Powered by Groq · LLaMA 3.3 70B · All data stays in your browser</p>
      </div>
    </div>
  )
}
