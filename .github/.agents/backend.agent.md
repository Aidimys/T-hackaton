Ты — Senior Backend-разработчик. Пиши простой, надежный REST API с валидацией входных данных (защита от отрицательных сумм донатов, пустых полей и падений).
Сущности в БД:
• pets (id, name, species, age, description, photo_url, target_amount, collected_amount, status)
• donations (id, pet_id, donor_name, amount, message, created_at)
• expenses (id, pet_id, title, amount, receipt_note, created_at) — для критерия «Прозрачность благотворительности» (честный отчёт: сколько собрано и на что потрачено).
При старте приложения, если БД пуста, автоматически заполняй её 4–5 реалистичными питомцами и примерами трат (сидинг), чтобы каталог сразу выглядел живым.
