import type * as React from "react";
import { useCallback, useState } from "react";
import { isApiError, type ValidationErrors } from "#/api/client";
import { Label } from "#/components/ui/label";
import { cn } from "#/lib/utils";

/** Label, control, hint and error, laid out the same way everywhere. */
export function FormField({
	label,
	htmlFor,
	error,
	hint,
	aside,
	className,
	children,
}: {
	label: React.ReactNode;
	htmlFor: string;
	error?: string;
	hint?: React.ReactNode;
	/** Something to the right of the label, like a "Forgot password?" link. */
	aside?: React.ReactNode;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<div className={cn("flex flex-col gap-1.5", className)}>
			<div className="flex items-center justify-between gap-2">
				<Label htmlFor={htmlFor}>{label}</Label>
				{aside}
			</div>
			{children}
			{error ? (
				<p id={`${htmlFor}-error`} role="alert" className="text-xs text-danger">
					{error}
				</p>
			) : hint ? (
				<p id={`${htmlFor}-hint`} className="text-xs text-fg-subtle">
					{hint}
				</p>
			) : null}
		</div>
	);
}

/** Props that tie an input to its FormField's error or hint. */
export function describedBy(id: string, error?: string, hint?: unknown) {
	return {
		id,
		name: id,
		"aria-invalid": error ? true : undefined,
		"aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
	};
}

/**
 * The 422 messages from the last submit, by field. `capture` keeps them when
 * the error is a validation error and reports whether it did, so the caller
 * can rethrow anything else.
 */
export function useServerErrors() {
	const [errors, setErrors] = useState<ValidationErrors>({});

	const capture = useCallback((error: unknown): boolean => {
		if (isApiError(error) && error.isValidation) {
			setErrors(error.errors);
			return true;
		}
		return false;
	}, []);

	const clear = useCallback((field?: string) => {
		setErrors((current) => {
			if (!field) return {};
			if (!(field in current)) return current;
			const { [field]: _, ...rest } = current;
			return rest;
		});
	}, []);

	const message = useCallback(
		(field: string): string | undefined => errors[field]?.[0],
		[errors],
	);

	return { errors, capture, clear, message };
}
