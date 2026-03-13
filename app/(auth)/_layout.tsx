import { Stack } from "expo-router";

/**
 * Auth group layout — renders a stack navigator for auth screens.
 *
 * Why: Auth screens (welcome, login, register) use a stack to allow
 * back navigation between them.
 */
export default function AuthLayout(): React.JSX.Element {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    />
  );
}
