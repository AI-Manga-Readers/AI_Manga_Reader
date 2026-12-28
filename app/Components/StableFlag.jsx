/* eslint-disable @next/next/no-img-element */
import { langToCountry } from "../constants/Flags";
import { FLAG_IMAGES } from "../constants/flagImages";

// The react-world-flags package put every flag in the world into the JavaScript of every
// page (1.25 MB compressed).
const StableFlag = ({ code, className }) => {
  const country = langToCountry[code] || "USA";
  if (country === "UN") return <span>Unknown</span>;

  const file = country === "USA" ? "us" : country.toLowerCase();

  return (
    <img
      alt={country}
      src={FLAG_IMAGES[file] ?? `/flags/${file}.svg`}
      className={className || "w-6 shadow-md shadow-black mr-2"}
    />
  );
};

export default StableFlag;
