import Module from "node:module";

const originalResolve = (Module as any)._resolveFilename;
(Module as any)._resolveFilename = function (
  request: string,
  parent: any,
  isMain: boolean,
  options: any
) {
  if (request.startsWith("react-native/Libraries/") || request === "react-native") {
    return require.resolve("react-native-web");
  }
  if (request === "expo-blur") return require.resolve("./tests/expo-blur-stub.tsx");   // native code on load; a stand-in under node
  return originalResolve.apply(this, arguments);
};

// Register asset extensions so require("./image.png") returns mock asset in tests
const assetExtensions = [".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp"];
for (const ext of assetExtensions) {
  (require.extensions as any)[ext] = (module: any, filename: string) => {
    module.exports = { uri: "mock-asset" };
  };
}

const originalRequire = Module.prototype.require;
Module.prototype.require = function (path: string) {
  if (path.endsWith(".png") || path.endsWith(".jpg") || path.endsWith(".jpeg") || path.endsWith(".svg")) {
    return { uri: "mock-asset" };
  }
  if (path === "react-native-safe-area-context") {
    return {
      useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
      SafeAreaProvider: ({ children }: any) => children,
      SafeAreaView: ({ children }: any) => children,
    };
  }
  if (path === "expo-status-bar") {
    return { StatusBar: () => null };
  }
  if (path === "react-native-svg") {
    const React = require("react");
    const createWebSvg = (tag: string) => {
      const Comp = (props: any) => React.createElement(tag, props, props.children);
      Comp.displayName = tag;
      return Comp;
    };
    const SvgComp = createWebSvg("svg");
    return {
      __esModule: true,
      default: SvgComp,
      Svg: SvgComp,
      Path: createWebSvg("path"),
      Circle: createWebSvg("circle"),
      Ellipse: createWebSvg("ellipse"),
      Polygon: createWebSvg("polygon"),
      Polyline: createWebSvg("polyline"),
      Rect: createWebSvg("rect"),
      Line: createWebSvg("line"),
      G: createWebSvg("g"),
      Defs: createWebSvg("defs"),
      LinearGradient: createWebSvg("linearGradient"),
      RadialGradient: createWebSvg("radialGradient"),
      Stop: createWebSvg("stop"),
      ClipPath: createWebSvg("clipPath"),
    };
  }
  // The string parser (pay logos) draws a box that keeps the xml, so a test can read it.
  if (path === "react-native-svg/css") {
    const React = require("react");
    const SvgXml = ({ xml, width, height }: any) => React.createElement("div", { "data-svg": "1", width, height, dangerouslySetInnerHTML: { __html: xml } });
    return { __esModule: true, SvgCss: SvgXml, SvgXml };
  }
  return (originalRequire as any).apply(this, arguments);
};
