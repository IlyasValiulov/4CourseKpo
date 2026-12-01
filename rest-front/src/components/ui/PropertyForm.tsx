import { useEffect, useState } from 'react';
import { Box, Button, IconButton, Paper, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';

import type { Property, PropertyRequest } from '@/features/properties/types/property';

interface CharacteristicField {
  id: number;
  name: string;
  value: string;
}

interface PropertyFormProps {
  property?: Property;
  loading?: boolean;
  onSubmit: (request: PropertyRequest) => Promise<void>;
  onCancel?: () => void;
}

interface FormErrors {
  title?: string;
  description?: string;
  address?: string;
  pricePerDay?: string;
  characteristics?: string;
}

const createEmptyCharacteristic = (id: number): CharacteristicField => ({
  id,
  name: '',
  value: '',
});

export function PropertyForm({ property, loading = false, onSubmit, onCancel }: PropertyFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [pricePerDay, setPricePerDay] = useState('');

  const [characteristics, setCharacteristics] = useState<CharacteristicField[]>([
    createEmptyCharacteristic(1),
  ]);

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (!property) {
      return;
    }

    setTitle(property.title);
    setDescription(property.description);
    setAddress(property.address);
    setPricePerDay(String(property.pricePerDay));

    const entries = Object.entries(property.characteristics ?? {});

    setCharacteristics(
      entries.length > 0
        ? entries.map(([name, value], index) => ({
            id: index + 1,
            name,
            value,
          }))
        : [createEmptyCharacteristic(1)],
    );
  }, [property]);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!title.trim()) {
      nextErrors.title = 'Введите название объявления';
    } else if (title.trim().length > 200) {
      nextErrors.title = 'Максимум 200 символов';
    }

    if (!description.trim()) {
      nextErrors.description = 'Введите описание объявления';
    } else if (description.trim().length > 10000) {
      nextErrors.description = 'Максимум 10000 символов';
    }

    if (!address.trim()) {
      nextErrors.address = 'Введите адрес объекта';
    } else if (address.trim().length > 500) {
      nextErrors.address = 'Максимум 500 символов';
    }

    const price = Number(pricePerDay.replace(',', '.'));

    if (!pricePerDay.trim()) {
      nextErrors.pricePerDay = 'Укажите стоимость за сутки';
    } else if (!Number.isFinite(price) || price <= 0) {
      nextErrors.pricePerDay = 'Стоимость должна быть больше нуля';
    }

    if (characteristics.length === 0) {
      nextErrors.characteristics = 'Добавьте хотя бы одну характеристику';
    } else {
      const hasEmptyCharacteristic = characteristics.some(
        (item) => !item.name.trim() || !item.value.trim(),
      );

      if (hasEmptyCharacteristic) {
        nextErrors.characteristics = 'Заполните название и значение каждой характеристики';
      }

      const names = characteristics.map((item) => item.name.trim().toLocaleLowerCase());

      if (new Set(names).size !== names.length) {
        nextErrors.characteristics = 'Названия характеристик не должны повторяться';
      }

      if (
        characteristics.some(
          (item) => item.name.trim().length > 100 || item.value.trim().length > 500,
        )
      ) {
        nextErrors.characteristics = 'Название характеристики — до 100 символов, значение — до 500';
      }
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const handleAddCharacteristic = () => {
    const nextId = Math.max(0, ...characteristics.map((item) => item.id)) + 1;

    setCharacteristics((current) => [...current, createEmptyCharacteristic(nextId)]);
  };

  const handleRemoveCharacteristic = (id: number) => {
    setCharacteristics((current) => current.filter((item) => item.id !== id));
  };

  const handleCharacteristicChange = (id: number, field: 'name' | 'value', value: string) => {
    setCharacteristics((current) =>
      current.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  const handleSubmit = async () => {
    setSubmitError('');

    if (!validate()) {
      return;
    }

    const characteristicsMap = Object.fromEntries(
      characteristics.map((item) => [item.name.trim(), item.value.trim()]),
    );

    const request: PropertyRequest = {
      title: title.trim(),
      description: description.trim(),
      address: address.trim(),
      pricePerDay: Number(pricePerDay.replace(',', '.')),
      characteristics: characteristicsMap,
    };

    try {
      await onSubmit(request);
    } catch {
      setSubmitError('Не удалось сохранить объявление. Попробуйте ещё раз.');
    }
  };

  return (
    <Paper elevation={2} sx={{ p: 3 }}>
      <Stack spacing={3}>
        <Typography variant="h5" fontWeight={600}>
          {property ? 'Редактирование объявления' : 'Новое объявление'}
        </Typography>

        <TextField
          label="Название объявления"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={Boolean(errors.title)}
          helperText={errors.title}
          required
          fullWidth
          inputProps={{ maxLength: 200 }}
        />

        <TextField
          label="Описание"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          error={Boolean(errors.description)}
          helperText={errors.description}
          required
          fullWidth
          multiline
          minRows={5}
          inputProps={{ maxLength: 10000 }}
        />

        <TextField
          label="Адрес"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          error={Boolean(errors.address)}
          helperText={errors.address}
          required
          fullWidth
          inputProps={{ maxLength: 500 }}
        />

        <TextField
          label="Стоимость аренды за сутки"
          value={pricePerDay}
          onChange={(event) => setPricePerDay(event.target.value)}
          error={Boolean(errors.pricePerDay)}
          helperText={errors.pricePerDay}
          required
          fullWidth
          type="number"
          inputProps={{ min: 0.01, step: 0.01 }}
        />

        <Box>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={2}
            sx={{ mb: 2 }}
          >
            <Typography variant="h6">Характеристики *</Typography>

            <Button startIcon={<AddIcon />} onClick={handleAddCharacteristic} variant="outlined">
              Добавить
            </Button>
          </Stack>

          <Stack spacing={2}>
            {characteristics.map((item, index) => (
              <Stack
                key={item.id}
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                alignItems="flex-start"
              >
                <TextField
                  label="Название характеристики"
                  value={item.name}
                  onChange={(event) =>
                    handleCharacteristicChange(item.id, 'name', event.target.value)
                  }
                  required
                  fullWidth
                  inputProps={{ maxLength: 100 }}
                />

                <TextField
                  label="Значение"
                  value={item.value}
                  onChange={(event) =>
                    handleCharacteristicChange(item.id, 'value', event.target.value)
                  }
                  required
                  fullWidth
                  inputProps={{ maxLength: 500 }}
                />

                <IconButton
                  color="error"
                  aria-label={`Удалить характеристику ${index + 1}`}
                  onClick={() => handleRemoveCharacteristic(item.id)}
                  disabled={characteristics.length === 1}
                >
                  <DeleteOutlineIcon />
                </IconButton>
              </Stack>
            ))}
          </Stack>

          {errors.characteristics && (
            <Typography color="error" variant="body2" sx={{ mt: 1 }}>
              {errors.characteristics}
            </Typography>
          )}
        </Box>

        {submitError && <Typography color="error">{submitError}</Typography>}

        <Stack direction="row" spacing={2}>
          <Button variant="contained" onClick={handleSubmit} disabled={loading}>
            {loading ? 'Сохранение...' : 'Сохранить'}
          </Button>

          {onCancel && (
            <Button variant="outlined" color="inherit" onClick={onCancel} disabled={loading}>
              Отмена
            </Button>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
