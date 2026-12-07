import { Component } from 'react'

/** Keeps one broken panel or scene from blanking the whole app. */
export class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error) {
    console.error(error)
  }
  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="p-4 text-[13px] text-muted" role="alert">
        Something went wrong here. Try another tab or lesson.
      </div>
    )
  }
}
