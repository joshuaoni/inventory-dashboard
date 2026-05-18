import loaderEllipse from '../../assets/loader-ellipse.png';
import loader4 from '../../assets/loader-4.png';

const WAVE_1 = "M0,18 C30,4 70,32 120,18 C170,4 210,32 260,18 C310,4 350,32 400,18 C450,4 490,32 540,18 C590,4 630,32 680,18 C730,4 760,32 800,18 L800,40 L0,40 Z";
const WAVE_2 = "M0,12 C40,24 90,2 140,14 C190,26 230,4 280,16 C330,28 380,6 430,18 C480,30 530,8 580,20 C630,32 680,10 730,22 C770,30 790,14 800,18 L800,40 L0,40 Z";
const WAVE_3 = "M0,20 C50,8 90,28 150,16 C210,4 250,26 310,14 C370,2 420,24 480,12 C540,0 580,22 640,10 C700,0 750,20 800,14 L800,40 L0,40 Z";

interface Meta4LoaderProps {
  /** Size of the '4' shape in pixels. Defaults to 60. */
  size?: number;
}

export function Meta4Loader({ size = 60 }: Meta4LoaderProps) {
  const scale = size / 120;
  const circleSize = 48 * scale;
  const circleBottom = -47 * scale;

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
    }}>
      <style>{`
        @keyframes meta4-circle-rise {
          0%       { transform: translateY(100%); }
          15%      { transform: translateY(0%); }
          85%      { transform: translateY(0%); }
          100%     { transform: translateY(100%); }
        }
        @keyframes meta4-four-rise {
          0%, 15%  { transform: translateY(100%); }
          30%, 85% { transform: translateY(0%); }
          100%     { transform: translateY(100%); }
        }
        @keyframes meta4-wave-a {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
        @keyframes meta4-wave-b {
          from { transform: translateX(-50%); }
          to   { transform: translateX(0); }
        }
        @keyframes meta4-wave-c {
          from { transform: translateX(-25%); }
          to   { transform: translateX(-75%); }
        }
        @keyframes meta4-wave-fade-four {
          0%, 30%  { opacity: 1; }
          84%      { opacity: 1; }
          85%      { opacity: 0; }
          100%     { opacity: 0; }
        }
      `}</style>

      <div style={{ position: 'relative', width: size, height: size * 1.4 }}>
        <div style={{ position: 'relative', width: '100%', height: size }}>

          {/* 4 shape */}
          <div style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            overflow: 'hidden',
            WebkitMaskImage: `url(${loader4})`,
            maskImage: `url(${loader4})`,
            WebkitMaskSize: '100% 100%',
            maskSize: '100% 100%',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
          }}>
            <img src={loader4} alt="" style={{ width: '100%', display: 'block', visibility: 'hidden' }} />

            {/* Rising liquid */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, animation: 'meta4-four-rise 4s ease-in-out infinite' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'linear-gradient(to top, #13438D, #12345D)' }} />
              
              {/* Wave layers */}
              <div style={{ animation: 'meta4-wave-fade-four 4s ease-in-out infinite' }}>
                <div style={{ position: 'absolute', top: -10 * scale, left: 0, animation: 'meta4-wave-a 2.8s linear infinite' }}>
                  <svg viewBox="0 0 800 40" width={400 * scale} height={40 * scale} preserveAspectRatio="none">
                    <path d={WAVE_1} fill="#13438D" />
                  </svg>
                </div>
                <div style={{ position: 'absolute', top: -6 * scale, left: 0, animation: 'meta4-wave-b 4.0s linear infinite' }}>
                  <svg viewBox="0 0 800 40" width={400 * scale} height={40 * scale} preserveAspectRatio="none">
                    <path d={WAVE_2} fill="rgba(19,67,141,0.55)" />
                  </svg>
                </div>
                <div style={{ position: 'absolute', top: -3 * scale, left: 0, animation: 'meta4-wave-c 5.5s linear infinite' }}>
                  <svg viewBox="0 0 800 40" width={400 * scale} height={40 * scale} preserveAspectRatio="none">
                    <path d={WAVE_3} fill="rgba(18,52,93,0.35)" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Circle shape */}
          <div style={{
            position: 'absolute',
            width: circleSize,
            height: circleSize,
            bottom: circleBottom,
            left: '38%',
            overflow: 'hidden',
            WebkitMaskImage: `url(${loaderEllipse})`,
            maskImage: `url(${loaderEllipse})`,
            WebkitMaskSize: '100% 100%',
            maskSize: '100% 100%',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
          }}>
            {/* Rising liquid */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, animation: 'meta4-circle-rise 4s ease-in-out infinite' }}>
              <div style={{ width: '100%', height: '100%', background: '#14479B' }} />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
