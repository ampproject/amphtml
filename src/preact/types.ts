import type {ComponentChildren, FunctionalComponent, JSX} from 'preact';

export type {
  Component,
  ComponentChildren,
  ComponentChild,
  ComponentProps,
  ComponentType,
  FunctionalComponent,
  Ref,
  RefObject,
  RenderableProps,
  VNode,
} from 'preact';

export type FC<P = {}> = FunctionalComponent<P>;

export type EventHandler<E extends JSX.TargetedEvent> = JSX.EventHandler<E>;
export type HTMLAttributes<RefType extends EventTarget = EventTarget> =
  JSX.HTMLAttributes<RefType>;
export type IntrinsicElements = JSX.IntrinsicElements;
export type PropsWithChildren<TProps = {}> = TProps & {
  children?: ComponentChildren;
};
