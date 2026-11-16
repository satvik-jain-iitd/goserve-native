import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StorybookUI } from "./StorybookUI";

export const App: React.FC = () => {
  return (
    <SafeAreaProvider>
      <StorybookUI />
    </SafeAreaProvider>
  );
};

export default App;
