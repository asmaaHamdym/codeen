/**
 * In-memory state for the ID verification flow (prompts/07). Lives in verify/_layout, so it's
 * cleared when the flow closes. Photos are never written to storage by the app; they're only
 * sent to POST /api/verification/.
 */
import { createContext, use, useState, type ReactNode } from "react";

import type { DocumentType, Photo } from "./api";

type VerifyFlow = {
  documentType: DocumentType | null;
  setDocumentType: (type: DocumentType) => void;
  idPhoto: Photo | null;
  setIdPhoto: (photo: Photo) => void;
  selfie: Photo | null;
  setSelfie: (photo: Photo) => void;
};

const VerifyFlowContext = createContext<VerifyFlow | null>(null);

export function VerifyFlowProvider({ children }: { children: ReactNode }) {
  const [documentType, setDocumentType] = useState<DocumentType | null>(null);
  const [idPhoto, setIdPhoto] = useState<Photo | null>(null);
  const [selfie, setSelfie] = useState<Photo | null>(null);

  return (
    <VerifyFlowContext
      value={{ documentType, setDocumentType, idPhoto, setIdPhoto, selfie, setSelfie }}
    >
      {children}
    </VerifyFlowContext>
  );
}

export function useVerifyFlow(): VerifyFlow {
  const ctx = use(VerifyFlowContext);
  if (!ctx) throw new Error("useVerifyFlow must be used inside verify/_layout");
  return ctx;
}

/** Lowercase document name for titles: "Scan the front of your passport". */
export const documentNoun: Record<DocumentType, string> = {
  passport: "passport",
  driving_licence: "driving licence",
  national_id: "ID card",
};
