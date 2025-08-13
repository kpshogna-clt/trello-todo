import React, { useState, useEffect } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { v4 as uuidv4 } from "uuid";
import { FaEdit } from "react-icons/fa";

import "./App.css";

const initialData = {
  cards: {
    "card-1": { id: "card-1", content: "First task" },
    "card-2": { id: "card-2", content: "Second task" },
    "card-3": { id: "card-3", content: "Third task" }
  },
  columns: {
    "column-1": {
      id: "column-1",
      title: (
        <>
           To Do
        </>
      ),
      cardIds: ["card-1", "card-2"]
    },
    "column-2": {
      id: "column-2",
      title: (
        <>
           In Progress
        </>
      ),
      cardIds: ["card-3"]
    },
    "column-3": {
      id: "column-3",
      title: (
        <>
           Done
        </>
      ),
      cardIds: []
    }
  },
  columnOrder: ["column-1", "column-2", "column-3"]
};

function App() {
  const [data, setData] = useState(() => {
    const s = localStorage.getItem("trello-data");
    return s ? JSON.parse(s) : initialData;
  });

  useEffect(() => {
    localStorage.setItem("trello-data", JSON.stringify(data));
  }, [data]);

  const onDragEnd = (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    )
      return;

    const start = data.columns[source.droppableId];
    const finish = data.columns[destination.droppableId];

    if (start === finish) {
      const newCardIds = Array.from(start.cardIds);
      newCardIds.splice(source.index, 1);
      newCardIds.splice(destination.index, 0, draggableId);
      const newColumn = { ...start, cardIds: newCardIds };
      setData({
        ...data,
        columns: { ...data.columns, [newColumn.id]: newColumn }
      });
      return;
    }

    const startCardIds = Array.from(start.cardIds);
    startCardIds.splice(source.index, 1);
    const newStart = { ...start, cardIds: startCardIds };

    const finishCardIds = Array.from(finish.cardIds);
    finishCardIds.splice(destination.index, 0, draggableId);
    const newFinish = { ...finish, cardIds: finishCardIds };

    setData({
      ...data,
      columns: {
        ...data.columns,
        [newStart.id]: newStart,
        [newFinish.id]: newFinish
      }
    });
  };

  const addCard = (columnId, text) => {
    if (!text || !text.trim()) return;
    const id = uuidv4();
    const newCard = { id, content: text.trim() };
    const newCards = { ...data.cards, [id]: newCard };
    const column = data.columns[columnId];
    const newCardIds = [id, ...column.cardIds];
    const newColumn = { ...column, cardIds: newCardIds };
    setData({
      ...data,
      cards: newCards,
      columns: { ...data.columns, [columnId]: newColumn }
    });
  };

  const deleteCard = (columnId, cardId) => {
    const { [cardId]: removed, ...rest } = data.cards;
    const column = data.columns[columnId];
    const newCardIds = column.cardIds.filter((c) => c !== cardId);
    const newColumn = { ...column, cardIds: newCardIds };
    setData({
      ...data,
      cards: rest,
      columns: { ...data.columns, [columnId]: newColumn }
    });
  };

  const editCard = (columnId, cardId, newText) => {
    if (!newText.trim()) return;
    const updatedCards = {
      ...data.cards,
      [cardId]: { ...data.cards[cardId], content: newText.trim() }
    };
    setData({ ...data, cards: updatedCards });
  };

  return (
    <div className="App">
      <h1>
        <center>To-Do-List</center>
      </h1>
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="board">
          {data.columnOrder.map((colId) => {
            const column = data.columns[colId];
            const cards = column.cardIds.map((id) => data.cards[id]);
            return (
              <Column
                key={column.id}
                column={column}
                cards={cards}
                addCard={addCard}
                deleteCard={deleteCard}
                editCard={editCard}
              />
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
}

function Column({ column, cards, addCard, deleteCard, editCard }) {
  const [text, setText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editCardId, setEditCardId] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isEditing) {
      editCard(column.id, editCardId, text);
      setIsEditing(false);
      setEditCardId(null);
    } else {
      addCard(column.id, text);
    }
    setText("");
  };

  const handleEditClick = (card) => {
    setText(card.content);
    setIsEditing(true);
    setEditCardId(card.id);
  };

  return (
    <div className="column">
      <h2>{column.title}</h2>
      <form onSubmit={handleSubmit} className="add-form">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a To-Do"
        />
        <button type="submit">{isEditing ? "Edit" : "Add"}</button>
      </form>

      <Droppable droppableId={column.id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`card-list ${
              snapshot.isDraggingOver ? "dropping" : ""
            }`}
          >
            {cards.map((card, index) => (
              <Card
                key={card.id}
                card={card}
                index={index}
                columnId={column.id}
                deleteCard={deleteCard}
                handleEditClick={handleEditClick}
              />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
}

function Card({ card, index, columnId, deleteCard, handleEditClick }) {
  return (
    <Draggable draggableId={card.id} index={index}>
      {(provided, snapshot) => (
        <div
          className={`card ${snapshot.isDragging ? "dragging" : ""}`}
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
        >
          <div className="card-content">{card.content}</div>
          <div className="card-actions">
            <FaEdit
              className="edit-btn"
              onClick={() => handleEditClick(card)}
              style={{ cursor: "pointer", marginRight: "5px" }}
            />
            <button
              className="delete-btn"
              onClick={() => deleteCard(columnId, card.id)}
            >
              🗑
            </button>
          </div>
        </div>
      )}
    </Draggable>
  );
}

export default App;
