import { Icon } from "leaflet";
import reportPin from "../assets/report-pin.svg";

const reportMarkerIcon = new Icon({
  iconUrl: reportPin,
  iconSize: [40, 52],
  iconAnchor: [20, 52],
});

export default reportMarkerIcon;
