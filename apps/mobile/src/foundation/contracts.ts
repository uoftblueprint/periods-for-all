import type { Appearance } from "@/features/settings/appearance";

// Shared agreements. Discuss changes here before changing a screen's props.
export type User = { id: string; email: string };
export type Credentials = { email: string; password: string };
export type SignInResult =
  | { ok: true; user: User }
  | { ok: false; message: string };

export type AuthService = {
  getUser: () => Promise<User | null>;
  signIn: (credentials: Credentials) => Promise<SignInResult>;
  signOut: () => Promise<void>;
  // The real adapter will forward Supabase auth changes through this listener.
  subscribe: (listener: (user: User | null) => void) => () => void;
};

// Allowed values. The Settings type and normalizeSettings() both read these lists.
export const textSizes = ['standard', 'large', 'extraLarge', 'largest'] as const;
export const colorSchemes = ['light', 'dark', 'highContrast'] as const;

export type Settings = {
  textSize: (typeof textSizes)[number];
  colorScheme: (typeof colorSchemes)[number];
  reduceMotion: boolean;
};
// S4-08: first-run users start with large text (Holly's request), using the existing
// 'large' option rather than bigger base font sizes, so the size is scaled once.
// Saved choices always win over these defaults; see firstRunSettings().
export const defaultSettings: Settings = {
  textSize: 'large', colorScheme: 'light', reduceMotion: false,
};

export type LoginScreenProps = {
  signIn: AuthService['signIn'];
  onSignedIn: (user: User) => void;
};
export type SettingsScreenProps = {
  settings: Settings;
  onChange: (settings: Settings) => void;
};

// Interfaces for the reusable components the team will implement.
export type AppButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  selected?: boolean;
  appearance?: Appearance;
};
export type TextFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  editable?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  maxLength?: number;
  multiline?: boolean;
  onBlur?: () => void;
  appearance?: Appearance;
  placeholder?: string;
};
