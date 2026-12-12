import { Component, type ErrorInfo, type ReactNode } from 'react';

/**
 * H9: error boundary so a render crash in one panel never white-screens
 * the whole app. The fallback offers recovery without a full reload
 * (retry re-mounts the subtree; switching panels also recovers because
 * callers key the boundary by panel). Error details are logged to the
 * console only — never rendered, never sent anywhere, and no patient
 * data is attached.
 */
type Props = {
  children: ReactNode;
  /** Label shown in the fallback, e.g. the panel name. */
  label?: string;
  lang?: 'ar' | 'en';
};

type State = { hasError: boolean };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Console only: message + component stack, no patient data.
    console.error('[ErrorBoundary]', this.props.label ?? 'app', error.message, info.componentStack);
  }

  private retry = () => this.setState({ hasError: false });

  render() {
    if (!this.state.hasError) return this.props.children;
    const ar = this.props.lang !== 'en';
    return (
      <div
        role="alert"
        className="mx-auto my-8 max-w-md rounded-2xl border border-rose-300 bg-rose-50 p-6 text-center dark:border-rose-800 dark:bg-rose-950/40"
      >
        <p className="text-base font-bold text-rose-800 dark:text-rose-200">
          {ar ? 'حدث خطأ في عرض هذا القسم' : 'This section failed to display'}
        </p>
        <p className="mt-2 text-sm text-rose-700 dark:text-rose-300">
          {ar
            ? 'بقية التطبيق ما تزال تعمل. أعد المحاولة، أو انتقل إلى قسم آخر ثم عد.'
            : 'The rest of the app is still working. Retry, or switch to another section and come back.'}
        </p>
        <button
          type="button"
          onClick={this.retry}
          className="mt-4 min-h-[44px] rounded-xl bg-rose-700 px-5 py-2 text-sm font-bold text-white hover:bg-rose-800"
        >
          {ar ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>
    );
  }
}
