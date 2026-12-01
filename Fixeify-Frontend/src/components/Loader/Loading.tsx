import React from "react";

// Same branded splash as the one in index.html (styles live there), so the hand-over from the
// first paint to the app's own loading state is seamless instead of a different screen
const Loading: React.FC = () => {
  return (
    <div className="app-splash" role="status" aria-label="Loading Fixeify">
      <img className="app-splash__logo" src="/logo.png" alt="Fixeify" />
      <div className="app-splash__bar" />
    </div>
  );
};

export default Loading;
