/**
 * Jest setup: mocks for native modules and UI libraries.
 *
 * Why: @expo/vector-icons renders native icon fonts which aren't
 * available in the JSDOM test environment. This mock replaces the
 * Feather component with a simple Text node that renders the icon
 * name, making it queryable in tests without native font loading.
 */
jest.mock("@expo/vector-icons", () => {
  const React = require("react");
  const { Text } = require("react-native");

  /**
   * Minimal Feather mock: renders a Text node with the icon name
   * so tests can query by text or testID without needing native fonts.
   */
  const Feather = ({ name, testID, ...rest }) =>
    React.createElement(Text, { testID: testID ?? `icon-${name}`, ...rest }, name);

  return { Feather };
});
