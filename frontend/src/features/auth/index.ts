// Public surface of the auth feature: other features import from "@/features/auth" only.
export * from "./api/authApi";
export { useAuth } from "./hooks/useAuth";
export { default as AccountSettings } from "./components/settings/AccountSettings";
// Role-specific settings cards (e.g. admin "Delete account") build on the same parts.
export {
  BannerIcon,
  BannerLine,
  BannerTitle,
  RowSub,
  SettingsBanner,
  SettingsBody,
  SettingsRow,
  SettingsRows,
} from "./components/settings/SettingsParts";
export * from "./types/auth.types";
