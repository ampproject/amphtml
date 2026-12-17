import * as BabelCore from '@babel/core';

declare global {
  // Babel 8 ships its own types without @types/babel__core's global `babel` namespace.
  type babel = typeof BabelCore;
  namespace babel {
    type NodePath<T extends BabelCore.types.Node | null = BabelCore.types.Node> =
      BabelCore.NodePath<T>;
    type PluginObj<S extends BabelCore.PluginPass = BabelCore.PluginPass> =
      BabelCore.PluginObject<S>;
    type PluginPass = BabelCore.PluginPass;
    export import types = BabelCore.types;
  }

  interface CompilerNode {
    type: string;
    name: string;
    arguments: [];
    left: CompilerNode;
    right: CompilerNode;
  }

  interface EslintContext {
    report: Function;
  }

  interface Window {
    queryXpath: Function;
    wgxpath: {
      install: Function;
    };
    AMP: Function[];
    viewer: {
      receivedMessages?: number;
    };
    __coverage__: any;
    longTasks: PerformanceEntry[];
    cumulativeLayoutShift: number;
    largestContentfulPaint: number;
    measureStarted: number;
  }

  interface PerformanceEntry {
    loadTime: number;
    renderTime: number;
    value: number;
  }
  interface Error {
    status?: string | number;
  }

  namespace Mocha {
    interface TestFunction {
      configure: Function;
    }
  }

  namespace NodeJS {
    interface Global {
      repl?: () => Promise<unknown> & {
        controller;
        env;
        continue;
      };
      Key?: string;
      describes?: unknown;
      expect?: Function;
    }
  }
}

export {};
