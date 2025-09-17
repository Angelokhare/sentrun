import { Game } from "./Game";
import { useEffect, useState } from "react";
import "./Game.css"; // make sure this includes your rotating animation


function App() {

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 2000); // show loading for 2s
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="loading-container">
        <img
          src="loading.png"
          alt="Loading..."
          className="rotating loading-image"
        />
      </div>
    );
  }


  return <Game />;
}

export default App;