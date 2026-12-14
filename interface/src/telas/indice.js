import CampaignsHome from "./estudio/CampaignsHome.jsx";
import CampaignEditorPage from "./estudio/CampaignEditorPage.jsx";
import MotionEstilosStudio from "./estudio/MotionEstilosStudio.jsx";
import VozesStudio from "./estudio/VozesStudio.jsx";
import OraculoAds from "./estudio/OraculoAds.jsx";
import AprendeuStudio from "./estudio/AprendeuStudio.jsx";
import AjustesStudio from "./estudio/AjustesStudio.jsx";
import HiggsfieldStudio from "./estudio/HiggsfieldStudio.jsx";
import ConexoesIA from "./estudio/ConexoesIA.jsx";

export const ROTAS = [
  ["/", CampaignsHome, ""],
  ["/ads/editor", CampaignEditorPage, ""],
  ["/ads/editor/:id", CampaignEditorPage, ""],
  ["/editor", CampaignEditorPage, ""],
  ["/editor/:id", CampaignEditorPage, ""],
  ["/estilos", MotionEstilosStudio, ""],
  ["/vozes", VozesStudio, ""],
  ["/oraculo", OraculoAds, ""],
  ["/aprendeu", AprendeuStudio, ""],
  ["/ajustes", AjustesStudio, ""],
  ["/fila", AjustesStudio, ""],
  ["/ads/higgsfield", HiggsfieldStudio, ""],
  ["/higgsfield", HiggsfieldStudio, ""],
  ["/ads/conexoes", ConexoesIA, ""],
  ["/conexoes", ConexoesIA, ""],
];
