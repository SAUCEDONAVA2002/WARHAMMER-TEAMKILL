import { evaluateMap, generateMap, type GenerateMapInput } from "../../lib/mapGenerator";

self.onmessage = ({ data }: MessageEvent<GenerateMapInput>) => {
  const map = generateMap(data);
  self.postMessage({ map, balance: evaluateMap(map) });
};
