"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus } from "lucide-react";

import { KnowledgeCentreContentRenderer } from "@/components/knowledge-centre/knowledge-centre-content-renderer";
import { KnowledgeCentreImageAddClient } from "@/components/knowledge-centre/knowledge-centre-image-add-client";
import { KnowledgeCentreImageLibrary } from "@/components/knowledge-centre/knowledge-centre-image-library";
import {
  KnowledgeCentreRichTextEditor,
  type KnowledgeCentreRichTextEditorHandle
} from "@/components/knowledge-centre/knowledge-centre-rich-text-editor";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  MemberBookingDetailPageData,
  MemberBookingLessonField
} from "@/lib/member/bookings-service";
import {
  addMemberBookingHomeworkMessageForSession,
  setMemberBookingLastLessonDateForSession,
  updateMemberBookingCourseRequirementsForSession,
  updateMemberBookingLessonContentForSession,
  updateMemberBookingLessonPaidForSession,
  updateMemberBookingNameForSession,
  updateMemberBookingOverviewForSession
} from "@/lib/member/bookings-actions";
import {
  createEmptyKnowledgeContent,
  hasMeaningfulKnowledgeContent,
  removeInvalidKnowledgeContentImages
} from "@/lib/knowledge-centre/content";
import { searchKnowledgeCentreImagesForSession } from "@/lib/knowledge-centre/actions";
import {
  knowledgeCentreImagePickerTarget,
  knowledgeCentreImagePurpose
} from "@/lib/knowledge-centre/constants";
import type {
  KnowledgeCentreImageLibraryItem,
  KnowledgeCentreRichContent
} from "@/lib/knowledge-centre/types";

type MemberBookingDetailClientProps = {
  data: MemberBookingDetailPageData;
  imageLibrary: KnowledgeCentreImageLibraryItem[];
  backHref: string;
  backLabel: string;
};

type EditorTarget =
  | {
      kind: "bookingOverview" | "courseRequirements";
      title: string;
      description: string;
      content: KnowledgeCentreRichContent;
    }
  | {
      kind: MemberBookingLessonField;
      lessonBookingId: number;
      title: string;
      description: string;
      content: KnowledgeCentreRichContent;
    };

function getLessonFieldLabel(field: MemberBookingLessonField): string {
  switch (field) {
    case "lessonNotes":
      return "Lesson Notes";
    case "homework":
      return "Homework";
    case "homeworkReview":
      return "Homework Review";
    case "nextLesson":
      return "Next Lesson";
    default:
      return "Lesson Details";
  }
}

function ContentPanel(props: {
  title: string;
  content: KnowledgeCentreRichContent;
  emptyMessage: string;
  editLabel?: string | null;
  onEdit?: (() => void) | null;
}) {
  return (
    <div className="rounded-2xl border border-[#d4dce4] bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="text-lg font-semibold text-[#1c4966]">{props.title}</h3>
        {props.onEdit ? (
          <Button type="button" variant="outline" size="sm" onClick={props.onEdit}>
            {props.editLabel ?? "Edit"}
          </Button>
        ) : null}
      </div>

      <div className="mt-4">
        {hasMeaningfulKnowledgeContent(props.content) ? (
          <div className="prose prose-slate max-w-none">
            <KnowledgeCentreContentRenderer content={props.content} />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{props.emptyMessage}</p>
        )}
      </div>
    </div>
  );
}

export function MemberBookingDetailClient({
  data,
  imageLibrary,
  backHref,
  backLabel
}: MemberBookingDetailClientProps) {
  const router = useRouter();
  const editorRef = useRef<KnowledgeCentreRichTextEditorHandle | null>(null);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isNameDialogOpen, setIsNameDialogOpen] = useState(false);
  const [bookingNameDraft, setBookingNameDraft] = useState(data.bookingName);
  const [editorTarget, setEditorTarget] = useState<EditorTarget | null>(null);
  const [editorContent, setEditorContent] = useState<KnowledgeCentreRichContent>(
    createEmptyKnowledgeContent()
  );
  const [isImagePickerOpen, setIsImagePickerOpen] = useState(false);
  const [isImagePickerLoading, setIsImagePickerLoading] = useState(false);
  const [isImageUploadVisible, setIsImageUploadVisible] = useState(false);
  const [pickerItems, setPickerItems] = useState(imageLibrary);
  const [homeworkMessageDrafts, setHomeworkMessageDrafts] = useState<Record<number, string>>({});
  const [isLastLessonDialogOpen, setIsLastLessonDialogOpen] = useState(false);
  const [lastLessonDateDraft, setLastLessonDateDraft] = useState(
    data.lessonsGeneratedUntilDate ?? data.preferredStartDate
  );
  const [confirmLastLessonOpen, setConfirmLastLessonOpen] = useState(false);

  useEffect(() => {
    setBookingNameDraft(data.bookingName);
  }, [data.bookingName]);

  useEffect(() => {
    setPickerItems(imageLibrary);
  }, [imageLibrary]);

  useEffect(() => {
    setLastLessonDateDraft(data.lessonsGeneratedUntilDate ?? data.preferredStartDate);
  }, [data.lessonsGeneratedUntilDate, data.preferredStartDate]);

  function runServerAction(
    runner: () => Promise<{ ok: boolean; message: string }>,
    onSuccess?: () => void
  ) {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await runner();
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setSuccessMessage(result.message);
        onSuccess?.();
        router.refresh();
      })();
    });
  }

  async function refreshImageLibrary() {
    setIsImagePickerLoading(true);
    const result = await searchKnowledgeCentreImagesForSession({
      keywords: [],
      purpose: knowledgeCentreImagePurpose.CONTENT
    });

    if (!result.ok) {
      setErrorMessage(result.message);
      setSuccessMessage(null);
      setIsImagePickerLoading(false);
      return;
    }

    setPickerItems(result.items);
    setIsImagePickerLoading(false);
  }

  function openEditor(target: EditorTarget) {
    setEditorTarget(target);
    setEditorContent(target.content);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function applySelectedLibraryImage(
    item: KnowledgeCentreImageLibraryItem,
    resolvedPreviewUrl: string | null
  ) {
    if (!resolvedPreviewUrl) {
      setErrorMessage("That image preview is not ready yet. Try again in a moment.");
      setSuccessMessage(null);
      return;
    }

    editorRef.current?.insertImage({
      mediaId: item.mediaId,
      src: resolvedPreviewUrl,
      title: item.tags[0] ?? ""
    });
    setIsImagePickerOpen(false);
    setIsImageUploadVisible(false);
  }

  function saveEditorContent() {
    if (!editorTarget) {
      return;
    }

    const sanitized = removeInvalidKnowledgeContentImages(editorContent).content;

    if (editorTarget.kind === "bookingOverview") {
      runServerAction(
        () => updateMemberBookingOverviewForSession(data.bookingId, { content: sanitized }),
        () => setEditorTarget(null)
      );
      return;
    }

    if (editorTarget.kind === "courseRequirements") {
      runServerAction(
        () => updateMemberBookingCourseRequirementsForSession(data.bookingId, { content: sanitized }),
        () => setEditorTarget(null)
      );
      return;
    }

    if ("lessonBookingId" in editorTarget) {
      runServerAction(
        () =>
          updateMemberBookingLessonContentForSession(editorTarget.lessonBookingId, {
            field: editorTarget.kind,
            content: sanitized
          }),
        () => setEditorTarget(null)
      );
    }
  }

  function submitHomeworkMessage(lessonBookingId: number) {
    const message = homeworkMessageDrafts[lessonBookingId] ?? "";

    runServerAction(
      () => addMemberBookingHomeworkMessageForSession(lessonBookingId, { message }),
      () =>
        setHomeworkMessageDrafts((current) => ({
          ...current,
          [lessonBookingId]: ""
        }))
    );
  }

  return (
    <div className="space-y-6">
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {successMessage ? (
        <Alert variant="success">
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={backHref}>{backLabel}</Link>
        </Button>
        {data.canSetLastLesson ? (
          <Button type="button" variant="outline" onClick={() => setIsLastLessonDialogOpen(true)} disabled={isPending}>
            Set Last Lesson
          </Button>
        ) : null}
      </div>

      <section className="rounded-3xl border border-[#d4dce4] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Booking with {data.counterpartName}
            </p>
            <h1 className="text-3xl font-semibold text-[#1c4966]">{data.bookingName}</h1>
            <p className="text-sm text-muted-foreground">{data.scheduleSummary}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{data.currentUserRole === "tutor" ? "Tutor view" : "Student / parent view"}</Badge>
            {data.isOpenEnded ? <Badge variant="warning">Open ended</Badge> : <Badge variant="success">Fixed end date</Badge>}
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Date range
            </p>
            <p className="mt-2 text-sm font-medium text-[#1c4966]">{data.dateRangeLabel}</p>
          </div>
          <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Repeat
            </p>
            <p className="mt-2 text-sm font-medium text-[#1c4966]">{data.repeatLabel}</p>
          </div>
          <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Time
            </p>
            <p className="mt-2 text-sm font-medium text-[#1c4966]">{data.timeRangeLabel}</p>
          </div>
          <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Location
            </p>
            <p className="mt-2 text-sm font-medium text-[#1c4966]">{data.locationLabel}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          {data.canEditBookingName ? (
            <Button type="button" variant="outline" onClick={() => setIsNameDialogOpen(true)} disabled={isPending}>
              Set Booking Name
            </Button>
          ) : null}
          {data.generatedUntilLabel ? (
            <p className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] px-4 py-2 text-sm text-[#1c4966]">
              Lessons currently generated until {data.generatedUntilLabel}.
            </p>
          ) : null}
        </div>
      </section>

      {data.canViewOverview ? (
        <ContentPanel
          title="Overview"
          content={data.bookingOverviewContent}
          emptyMessage="No private tutor overview has been added yet."
          editLabel="Edit Overview"
          onEdit={
            data.canEditOverview
              ? () =>
                  openEditor({
                    kind: "bookingOverview",
                    title: "Edit Overview",
                    description: "This stays private to the tutor.",
                    content: data.bookingOverviewContent
                  })
              : null
          }
        />
      ) : null}

      <ContentPanel
        title="Course Requirements"
        content={data.courseRequirementsContent}
        emptyMessage="No course requirements have been shared yet."
        editLabel="Edit Course Requirements"
        onEdit={
          data.canEditCourseRequirements
            ? () =>
                openEditor({
                  kind: "courseRequirements",
                  title: "Edit Course Requirements",
                  description: "This is shared with the student or parent.",
                  content: data.courseRequirementsContent
                })
            : null
        }
      />

      <section className="rounded-3xl border border-[#d4dce4] bg-white p-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold text-[#1c4966]">Lessons</h2>
          <p className="text-sm text-muted-foreground">
            {data.lessons.length === 0
              ? "No lessons have been generated for this booking yet."
              : "Open a lesson to view or update the lesson details."}
          </p>
        </div>

        {data.lessons.length > 0 ? (
          <Accordion type="multiple" className="mt-5 space-y-3">
            {data.lessons.map((lesson) => (
              <AccordionItem
                key={lesson.lessonBookingId}
                value={String(lesson.lessonBookingId)}
                className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] px-4"
              >
                <AccordionTrigger className="py-4 text-left hover:no-underline">
                  <div className="flex flex-1 flex-wrap items-center justify-between gap-3 pr-3">
                    <div>
                      <p className="text-base font-semibold text-[#1c4966]">
                        {lesson.weekdayLabel}, {lesson.dateLabel}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {lesson.startTimeLocal} - {lesson.endTimeLocal}
                      </p>
                    </div>
                    {data.canSetPaid ? (
                      lesson.isPaid ? (
                        <Badge variant="success">Paid</Badge>
                      ) : (
                        <Badge variant="secondary">Unpaid</Badge>
                      )
                    ) : null}
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="space-y-4">
                    {data.canSetPaid ? (
                      <div className="flex flex-wrap gap-3">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isPending}
                          onClick={() =>
                            runServerAction(() =>
                              updateMemberBookingLessonPaidForSession(lesson.lessonBookingId, {
                                paid: !lesson.isPaid
                              })
                            )
                          }
                        >
                          {lesson.isPaid ? "Mark Unpaid" : "Mark Paid"}
                        </Button>
                      </div>
                    ) : null}

                    <ContentPanel
                      title="Lesson Notes"
                      content={lesson.lessonNotesContent}
                      emptyMessage="No lesson notes have been added yet."
                      editLabel="Edit Lesson Notes"
                      onEdit={
                        data.canEditLessonFields
                          ? () =>
                              openEditor({
                                kind: "lessonNotes",
                                lessonBookingId: lesson.lessonBookingId,
                                title: `Edit ${getLessonFieldLabel("lessonNotes")}`,
                                description: "These notes are shared with the student or parent.",
                                content: lesson.lessonNotesContent
                              })
                          : null
                      }
                    />

                    <ContentPanel
                      title="Homework"
                      content={lesson.homeworkContent}
                      emptyMessage="No homework has been set yet."
                      editLabel="Edit Homework"
                      onEdit={
                        data.canEditLessonFields
                          ? () =>
                              openEditor({
                                kind: "homework",
                                lessonBookingId: lesson.lessonBookingId,
                                title: `Edit ${getLessonFieldLabel("homework")}`,
                                description: "This is shared with the student or parent.",
                                content: lesson.homeworkContent
                              })
                          : null
                      }
                    />

                    <div className="rounded-2xl border border-[#d4dce4] bg-white p-4">
                      <div className="space-y-1">
                        <h3 className="text-lg font-semibold text-[#1c4966]">Homework Questions</h3>
                        <p className="text-sm text-muted-foreground">
                          Ask questions about the homework or reply to the thread here.
                        </p>
                      </div>

                      {lesson.homeworkMessages.length > 0 ? (
                        <div className="mt-4 space-y-3">
                          {lesson.homeworkMessages.map((message) => (
                            <div
                              key={message.homeworkMessageId}
                              className={`rounded-2xl border p-4 ${
                                message.sentByCurrentUser
                                  ? "border-[#d6e4ef] bg-[#f7fbff]"
                                  : "border-[#ead8b6] bg-[#fffaf1]"
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-medium text-[#1c4966]">{message.authorLabel}</p>
                                <p className="text-xs text-muted-foreground">{message.createdAtLabel}</p>
                              </div>
                              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#1c4966]">
                                {message.message}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-4 text-sm text-muted-foreground">
                          No homework questions have been added yet.
                        </p>
                      )}

                      {data.canAddHomeworkMessages ? (
                        <div className="mt-4 space-y-2">
                          <Label htmlFor={`homework-message-${lesson.lessonBookingId}`}>
                            {data.currentUserRole === "tutor" ? "Reply or add guidance" : "Ask a homework question"}
                          </Label>
                          <Textarea
                            id={`homework-message-${lesson.lessonBookingId}`}
                            value={homeworkMessageDrafts[lesson.lessonBookingId] ?? ""}
                            onChange={(event) =>
                              setHomeworkMessageDrafts((current) => ({
                                ...current,
                                [lesson.lessonBookingId]: event.target.value
                              }))
                            }
                            rows={4}
                            placeholder={
                              data.currentUserRole === "tutor"
                                ? "Reply about the homework or add extra guidance."
                                : "Ask a question about the homework for this lesson."
                            }
                            disabled={isPending}
                          />
                          <div className="flex justify-end">
                            <Button
                              type="button"
                              disabled={
                                isPending ||
                                (homeworkMessageDrafts[lesson.lessonBookingId] ?? "").trim().length < 2
                              }
                              onClick={() => submitHomeworkMessage(lesson.lessonBookingId)}
                            >
                              Send Message
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <ContentPanel
                      title="Homework Review"
                      content={lesson.homeworkReviewContent}
                      emptyMessage="No homework review has been added yet."
                      editLabel="Edit Homework Review"
                      onEdit={
                        data.canEditLessonFields
                          ? () =>
                              openEditor({
                                kind: "homeworkReview",
                                lessonBookingId: lesson.lessonBookingId,
                                title: `Edit ${getLessonFieldLabel("homeworkReview")}`,
                                description: "This is shared with the student or parent.",
                                content: lesson.homeworkReviewContent
                              })
                          : null
                      }
                    />

                    {data.canViewNextLesson ? (
                      <ContentPanel
                        title="Next Lesson"
                        content={lesson.nextLessonContent}
                        emptyMessage="No private next-lesson notes have been added yet."
                        editLabel="Edit Next Lesson"
                        onEdit={
                          data.canEditLessonFields
                            ? () =>
                                openEditor({
                                  kind: "nextLesson",
                                  lessonBookingId: lesson.lessonBookingId,
                                  title: `Edit ${getLessonFieldLabel("nextLesson")}`,
                                  description: "This stays private to the tutor.",
                                  content: lesson.nextLessonContent
                                })
                            : null
                        }
                      />
                    ) : null}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : null}
      </section>

      <Dialog open={isNameDialogOpen} onOpenChange={setIsNameDialogOpen}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Set Booking Name</DialogTitle>
            <DialogDescription>
              Give this booking a meaningful name for the tutor view.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="booking-name">Booking name</Label>
            <Input
              id="booking-name"
              value={bookingNameDraft}
              onChange={(event) => setBookingNameDraft(event.target.value)}
              disabled={isPending}
              maxLength={50}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsNameDialogOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isPending}
              onClick={() =>
                runServerAction(
                  () =>
                    updateMemberBookingNameForSession(data.bookingId, {
                      bookingName: bookingNameDraft
                    }),
                  () => setIsNameDialogOpen(false)
                )
              }
            >
              Save Name
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editorTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditorTarget(null);
            setIsImagePickerOpen(false);
            setIsImageUploadVisible(false);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-hidden border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">{editorTarget?.title}</DialogTitle>
            <DialogDescription>{editorTarget?.description}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 overflow-y-auto pr-1">
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsImagePickerOpen(true)}
                disabled={isPending}
              >
                <ImagePlus className="h-4 w-4" />
                Add Image
              </Button>
            </div>

            <KnowledgeCentreRichTextEditor
              ref={editorRef}
              value={editorContent}
              onChange={setEditorContent}
              disabled={isPending}
              onImageInsertError={(message) => {
                setErrorMessage(message);
                setSuccessMessage(null);
              }}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditorTarget(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="button" onClick={saveEditorContent} disabled={isPending}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isImagePickerOpen}
        onOpenChange={(open) => {
          setIsImagePickerOpen(open);
          if (!open) {
            setIsImageUploadVisible(false);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-6xl overflow-hidden border-[#d4dce4] bg-white p-0">
          <DialogHeader className="border-b border-[#d4dce4] px-6 pt-6">
            <DialogTitle className="text-[#1c4966]">Choose Content Image</DialogTitle>
            <DialogDescription>
              Upload a new image or choose one from your Knowledge Centre image library.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[calc(90vh-88px)] space-y-4 overflow-y-auto px-6 pb-6">
            {isImageUploadVisible ? (
              <KnowledgeCentreImageAddClient
                initialPickerTarget={knowledgeCentreImagePickerTarget.BLOG_CONTENT}
                onUploadComplete={async () => {
                  await refreshImageLibrary();
                  setIsImageUploadVisible(false);
                  setSuccessMessage("Image uploaded. You can now insert it into the lesson notes.");
                  setErrorMessage(null);
                }}
              />
            ) : null}

            <KnowledgeCentreImageLibrary
              initialItems={pickerItems}
              isLoading={isImagePickerLoading}
              onAddImageClick={() => setIsImageUploadVisible((current) => !current)}
              onSelectImage={applySelectedLibraryImage}
              pickerTarget={knowledgeCentreImagePickerTarget.BLOG_CONTENT}
            />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isLastLessonDialogOpen} onOpenChange={setIsLastLessonDialogOpen}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Set Last Lesson</DialogTitle>
            <DialogDescription>
              Choose the last lesson date for this open-ended booking.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="last-lesson-date">Last lesson date</Label>
            <Input
              id="last-lesson-date"
              type="date"
              value={lastLessonDateDraft}
              min={data.preferredStartDate}
              onChange={(event) => setLastLessonDateDraft(event.target.value)}
              disabled={isPending}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsLastLessonDialogOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                setIsLastLessonDialogOpen(false);
                setConfirmLastLessonOpen(true);
              }}
              disabled={isPending}
            >
              Set Date
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmLastLessonOpen} onOpenChange={setConfirmLastLessonOpen}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Confirm Last Lesson Date</DialogTitle>
            <DialogDescription>
              Lessons after {lastLessonDateDraft} will be removed and any missing lessons up to that
              date will be created.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmLastLessonOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isPending}
              onClick={() =>
                runServerAction(
                  () =>
                    setMemberBookingLastLessonDateForSession(data.bookingId, {
                      lastLessonDate: lastLessonDateDraft
                    }),
                  () => {
                    setConfirmLastLessonOpen(false);
                    setIsLastLessonDialogOpen(false);
                  }
                )
              }
            >
              Confirm Date
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
