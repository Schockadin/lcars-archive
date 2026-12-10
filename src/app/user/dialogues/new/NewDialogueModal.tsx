"use client";

import ModalOverlay from "@/components/ModalOverlay";
import type { NewContentData } from "@/app/user/content/newContentData";
import { NEW_CONTENT_TITLES } from "@/app/user/content/newContentForms";
import CreateDialogueForm from "./CreateDialogueForm";

export default function NewDialogueModal({
  userId,
  data,
  initialPartnerId,
  onClose,
}: {
  userId: number;
  data: NonNullable<NewContentData["dialogue"]>;
  initialPartnerId?: number;
  onClose: () => void;
}) {
  return (
    <ModalOverlay title={NEW_CONTENT_TITLES.dialogue} onClose={onClose} width={960}>
      <CreateDialogueForm
        userId={userId}
        draftOnCreate
        initialPartnerId={initialPartnerId}
        {...data}
      />
    </ModalOverlay>
  );
}
