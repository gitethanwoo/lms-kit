'use client'

import {
  CopyIcon,
  ImagePlusIcon,
  MoreHorizontalIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react'
import Image from 'next/image'
import * as React from 'react'

import { StateBadge } from '@/components/lms/status-badge'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import type { ImageAsset } from '@/lms/types'

/** A question as the quiz editor holds it. `correct` is -1 until a choice is marked. */
export type EditableQuestion = {
  /** Stable key for the editor: the saved id, or a temporary one. */
  key: string
  id?: string
  label: string
  prompt: string
  image?: ImageAsset
  /** A new image chosen for this question, uploaded on save. */
  newImage?: File
  /** For a copy: the saved question whose image it shares. */
  imageFrom?: string
  choices: string[]
  correct: number
  explanation: string
}

/** 34 · Edit one quiz question: name, prompt, image, choices, correct answer, explanation. */
export function QuizQuestionEditor({
  question,
  number,
  onChange,
  onDuplicate,
  onRemove,
}: {
  question: EditableQuestion
  number: number
  onChange: (next: Partial<EditableQuestion>) => void
  onDuplicate: () => void
  onRemove: () => void
}) {
  const { choices, correct } = question
  const imageInput = React.useRef<HTMLInputElement>(null)
  const preview = React.useMemo(
    () => (question.newImage ? URL.createObjectURL(question.newImage) : undefined),
    [question.newImage],
  )
  React.useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview)
    },
    [preview],
  )

  return (
    <FieldGroup>
      <div className="flex items-center justify-between gap-3 border-b pb-3">
        <h2 className="text-base font-semibold">Question {number}</h2>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Actions for question ${number}`}
            className={buttonVariants({ variant: 'ghost', size: 'icon' })}
          >
            <MoreHorizontalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={onDuplicate}>
              <CopyIcon />
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onRemove}>
              <Trash2Icon />
              Remove question
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Field>
        <FieldLabel htmlFor="question-label">Short name</FieldLabel>
        <Input
          id="question-label"
          value={question.label}
          maxLength={80}
          onChange={(event) => onChange({ label: event.target.value })}
          className="h-9"
        />
        <FieldDescription>Shown in the question list.</FieldDescription>
      </Field>

      <Field>
        <FieldLabel htmlFor="question-prompt">Question</FieldLabel>
        <Input
          id="question-prompt"
          value={question.prompt}
          maxLength={1000}
          onChange={(event) => onChange({ prompt: event.target.value })}
          className="h-9 text-base"
        />
      </Field>

      <Field>
        <FieldLabel>Image</FieldLabel>
        <Input
          ref={imageInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only w-px"
          aria-label="Choose an image"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onChange({ newImage: file })
            event.target.value = ''
          }}
        />
        {preview || question.image ? (
          <div className="flex items-center gap-4">
            <div className="relative aspect-[3/2] w-36 overflow-hidden rounded-md bg-muted">
              {preview ? (
                // A local file the person just chose: no optimizer involved.
                <Image
                  src={preview}
                  alt="New question image"
                  fill
                  unoptimized
                  className="object-cover"
                />
              ) : (
                question.image && (
                  <Image
                    src={question.image.src}
                    alt={question.image.alt}
                    fill
                    sizes="9rem"
                    className="object-cover"
                  />
                )
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange({ image: undefined, newImage: undefined })}
            >
              Remove image
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => imageInput.current?.click()}
          >
            <ImagePlusIcon data-icon="inline-start" />
            Add an image
          </Button>
        )}
        {question.newImage && (
          <FieldDescription>{question.newImage.name} · uploads when you save</FieldDescription>
        )}
      </Field>

      <FieldSet>
        <FieldLegend variant="label">Choices</FieldLegend>
        <RadioGroup
          aria-label="Correct answer"
          value={correct >= 0 ? String(correct) : ''}
          onValueChange={(value) => onChange({ correct: Number(value) })}
          className="gap-2"
        >
          {choices.map((choice, index) => (
            <div
              key={index}
              className="flex items-center gap-3 rounded-lg border px-3 py-1.5 has-data-checked:border-primary"
            >
              <RadioGroupItem
                value={String(index)}
                aria-label={`Mark choice ${index + 1} correct`}
              />
              <Input
                aria-label={`Choice ${index + 1}`}
                value={choice}
                maxLength={300}
                onChange={(event) =>
                  onChange({
                    choices: choices.map((value, position) =>
                      position === index ? event.target.value : value,
                    ),
                  })
                }
                className="h-9 flex-1 border-transparent shadow-none hover:border-input"
              />
              {index === correct && (
                <StateBadge tone="done" className="max-sm:hidden">
                  Correct
                </StateBadge>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove choice ${index + 1}`}
                disabled={choices.length <= 2 || index === correct}
                onClick={() =>
                  onChange({
                    choices: choices.filter((_, position) => position !== index),
                    correct: index < correct ? correct - 1 : correct,
                  })
                }
              >
                <XIcon />
              </Button>
            </div>
          ))}
        </RadioGroup>
        {correct < 0 && <FieldDescription>Mark the correct choice.</FieldDescription>}
        <Button
          type="button"
          variant="ghost"
          className="w-fit text-muted-foreground"
          disabled={choices.length >= 8}
          onClick={() => onChange({ choices: [...choices, ''] })}
        >
          <PlusIcon data-icon="inline-start" />
          Add choice
        </Button>
      </FieldSet>

      <Field>
        <FieldLabel htmlFor="question-explanation">Explanation</FieldLabel>
        <Textarea
          id="question-explanation"
          value={question.explanation}
          rows={2}
          maxLength={1000}
          onChange={(event) => onChange({ explanation: event.target.value })}
        />
      </Field>
    </FieldGroup>
  )
}
