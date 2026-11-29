import { Link, type Href } from 'expo-router';
import { Text } from 'react-native';
import { PreviewScreen } from '@/foundation/preview-screen';

export default function StartScreen() {
  return (
    <PreviewScreen title="Developer starting point">
      <Text>Component previews use separate demo accounts.</Text>
      <Link href="/login">Open login.</Link>
      <Link href="/signup">Open signup preview</Link>
      <Link href="/settings">Open settings.</Link>
      <Link href="/home">Open home.</Link>
      <Text>Sign-in required.</Text>
      <Link href="/appearance-preview">Open appearance preview</Link>
      <Link href="/playground">Open component playground</Link>
      <Link href="/display-setup-preview">Open display setup preview</Link>
      <Link href="/auth-preview">Open auth state preview</Link>
      <Link href="/theme-preview">Open Theme Selection Preview</Link>
      <Link href="/calendar-preview">Open calendar preview</Link>
      <Link href={'/period-editor-preview' as Href}>Open period editor preview</Link>
      <Link href="/symptoms-preview">Open symptoms preview</Link>
      <Link href="/daily-log-preview">Open daily log preview</Link>
      {/* TODO(S4-09): Remove this temporary preview link when production task routing lands. */}
      <Link href={'/spoon-tasks-preview' as Href}>Open spoon task preview (S4-09 has to remove it)</Link>
    </PreviewScreen>
  );
}
