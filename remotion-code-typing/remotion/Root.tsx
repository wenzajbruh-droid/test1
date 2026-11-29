import { Composition } from 'remotion';
import { CodeTyping } from './CodeTyping';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="CodeTyping"
    component={CodeTyping}
    durationInFrames={30 * 15}
    fps={30}
    width={1920}
    height={1080}
  />
);
