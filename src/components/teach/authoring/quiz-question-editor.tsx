'use client'

import { ImagePlusIcon, PlusIcon, XIcon } from 'lucide-react'
import Image from 'next/image'
import * as React from 'react'

import { StateBadge } from '@/components/lms/status-badge'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import type { QuizQuestion } from '@/lms/types'

/** 34 · Edit one quiz question: prompt, image, choices, correct answer, explanation. */
export function QuizQuestionEditor({ question }: { question: QuizQuestion }) {
  const [prompt, setPrompt] = React.useState(question.prompt)
  const [choices, setChoices] = React.useState(question.choices)
  const [correct, setCorrect] = React.useState(question.correct)
  const [explanation, setExplanation] = React.useState(question.explanation)
  const [image, setImage] = React.useState(question.image)

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="question-prompt">Question</FieldLabel>
        <Input id="question-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} className="h-10 text-base" />
      </Field>

      <Field>
        <FieldLabel>Image</FieldLabel>
        {image ? (
          <div className="flex items-center gap-4">
            <div className="relative aspect-[3/2] w-36 overflow-hidden rounded-md bg-muted">
              <Image src={image.src} alt={image.alt} fill sizes="9rem" className="object-cover" />
            </div>
            <Button variant="outline" size="sm" onClick={() => setImage(undefined)}>
              Remove image
            </Button>
          </div>
        ) : (
          <Button variant="outline" className="w-fit">
            <ImagePlusIcon data-icon="inline-start" />
            Add an image
          </Button>
        )}
      </Field>

      <FieldSet>
        <FieldLegend variant="label">Choices</FieldLegend>
        <RadioGroup
          aria-label="Correct answer"
          value={String(correct)}
          onValueChange={(value) => setCorrect(Number(value))}
          className="gap-2"
        >
          {choices.map((choice, index) => (
            <div
              key={index}
              className="flex items-center gap-3 rounded-lg border px-3 py-1.5 has-data-checked:border-primary"
            >
              <RadioGroupItem value={String(index)} aria-label={`Mark choice ${index + 1} correct`} />
              <Input
                aria-label={`Choice ${index + 1}`}
                value={choice}
                onChange={(event) =>
                  setChoices((current) => current.map((value, position) => (position === index ? event.target.value : value)))
                }
                className="h-9 flex-1 border-transparent shadow-none hover:border-input"
              />
              {index === correct && <StateBadge tone="done">Correct</StateBadge>}
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove choice ${index + 1}`}
                disabled={choices.length <= 2 || index === correct}
                onClick={() => {
                  setChoices((current) => current.filter((_, position) => position !== index))
                  if (index < correct) setCorrect((value) => value - 1)
                }}
              >
                <XIcon />
              </Button>
            </div>
          ))}
        </RadioGroup>
        <Button
          variant="ghost"
          className="w-fit text-muted-foreground"
          onClick={() => setChoices((current) => [...current, ''])}
        >
          <PlusIcon data-icon="inline-start" />
          Add choice
        </Button>
      </FieldSet>

      <Field>
        <FieldLabel htmlFor="question-explanation">Explanation</FieldLabel>
        <Textarea
          id="question-explanation"
          value={explanation}
          rows={2}
          onChange={(event) => setExplanation(event.target.value)}
        />
      </Field>
    </FieldGroup>
  )
}
