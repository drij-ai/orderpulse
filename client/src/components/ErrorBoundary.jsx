import { Component } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected rendering error"
    };
  }

  componentDidCatch(error, info) {
    console.error("OrderPulse UI boundary caught error:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: "" });
    if (typeof this.props.onReset === "function") {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="op-card op-error-boundary">
          <div className="op-error-boundary-head">
            <AlertTriangle size={20} />
            <h2>Terminal View Recovered Safely</h2>
          </div>
          <p className="op-error-boundary-copy">
            A display error occurred in this view ({this.state.errorMessage}). Your saved trades and
            settings remain safe.
          </p>
          <button type="button" onClick={this.handleReset} className="ob-cta-primary ob-btn-lift">
            <RotateCcw size={15} />
            <span>Reload View</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}