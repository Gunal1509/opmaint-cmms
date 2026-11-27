import { z } from 'zod';
import { FieldDefinition, PermitTypeDefinition, CustomSafetyContext } from './types';

/**
 * Dynamically builds a Zod schema from a PermitTypeDefinition's field definitions.
 * This is the core abstraction: server-side validation is 100% driven by data.
 * Adding a 5th permit type (e.g. Excavation) requires only adding its definition.
 */
export function buildTypeDataZodSchema(
  typeDef: PermitTypeDefinition,
  context?: CustomSafetyContext
): z.ZodTypeAny {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of typeDef.fields) {
    shape[field.key] = buildFieldSchema(field);
  }

  return z.object(shape).superRefine((data, ctx) => {
    if (typeDef.customValidation) {
      const result = typeDef.customValidation(data, context);
      if (!result.valid) {
        for (const err of result.errors) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: err.message,
            path: [err.field],
          });
        }
      }
    }
  });
}

function buildFieldSchema(field: FieldDefinition): z.ZodTypeAny {
  switch (field.kind) {
    case 'text': {
      let schema = z.string();
      if (field.required) {
        schema = schema.min(1, { message: `${field.label} is required` });
      }
      return field.required ? schema : schema.optional().or(z.literal(''));
    }

    case 'number': {
      let schema = z.coerce.number({
        required_error: `${field.label} is required`,
        invalid_type_error: `${field.label} must be a number`,
      });
      if (field.min !== undefined) {
        schema = schema.min(field.min, { message: `${field.label} must be at least ${field.min}${field.unit ? ' ' + field.unit : ''}` });
      }
      if (field.max !== undefined) {
        schema = schema.max(field.max, { message: `${field.label} must not exceed ${field.max}${field.unit ? ' ' + field.unit : ''}` });
      }
      return field.required ? schema : schema.optional().nullable();
    }

    case 'select': {
      let schema: z.ZodTypeAny = z.string();
      if (field.required) {
        schema = (schema as z.ZodString).min(1, { message: `Please select a valid ${field.label}` });
      }
      if (field.options && field.options.length > 0) {
        const validOptions = field.options;
        schema = schema.refine(
          (val) => !val || validOptions.includes(val),
          { message: `${field.label} must be one of: ${validOptions.join(', ')}` }
        );
      }
      return field.required ? schema : schema.optional().or(z.literal(''));
    }

    case 'boolean': {
      let schema: z.ZodTypeAny = z.boolean({
        invalid_type_error: `${field.label} must be true or false`,
      });
      if (field.required) {
        schema = schema.refine((v) => v === true, {
          message: `${field.label} is mandatory and must be confirmed`,
        });
      }
      return field.required ? schema : schema.optional();
    }

    case 'datetime': {
      let schema: z.ZodTypeAny = z.string();
      if (field.required) {
        schema = (schema as z.ZodString).min(1, { message: `${field.label} is required` });
      }
      schema = schema.refine(
        (val) => !val || !isNaN(Date.parse(val as string)),
        { message: `${field.label} must be a valid ISO date/time string` }
      );
      return field.required ? schema : schema.optional().or(z.literal(''));
    }

    case 'list': {
      let schema = z.array(z.string());
      if (field.required) {
        schema = schema.min(1, { message: `At least one item is required in ${field.label}` });
      }
      return field.required ? schema : schema.optional().default([]);
    }

    case 'table': {
      let schema = z.array(z.record(z.any()));
      if (field.required) {
        schema = schema.min(1, { message: `${field.label} must contain at least one entry` });
      }
      return field.required ? schema : schema.optional().default([]);
    }

    default:
      return z.any();
  }
}
