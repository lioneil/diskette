package httpserver

import (
	"errors"
	"io"
	"net/http"

	"github.com/lioneil/diskette/internal/api"
	"github.com/lioneil/diskette/internal/domain"
	"github.com/lioneil/diskette/internal/fail"
)

// addImage adds the request's body to a ticket as an image, as diskette attach does. The query's name is what the
// sender calls the file, and may be left out.
func (s *Server) addImage(w http.ResponseWriter, r *http.Request) {
	// The body is read before the lock, so a slow sender holds nobody up. The one byte over the limit is what a longer
	// body leaves in data, and Attach refuses it in its own words.
	data, err := io.ReadAll(http.MaxBytesReader(w, r.Body, domain.MaxImage+1))
	var tooBig *http.MaxBytesError
	if err != nil && !errors.As(err, &tooBig) {
		writeJSON(w, http.StatusBadRequest, api.ErrorEnvelope{Error: api.Error{Code: string(fail.Validation), Message: "the request body could not be read: " + err.Error()}})
		return
	}
	s.write(w, "", func() (int, any, error) {
		image, err := s.svc.Attach(r.PathValue("code"), r.URL.Query().Get("name"), data)
		return http.StatusCreated, image, err
	})
}

// removeImage deletes an image of a ticket that no text of the ticket links, and answers 204.
func (s *Server) removeImage(w http.ResponseWriter, r *http.Request) {
	s.write(w, "", func() (int, any, error) {
		return http.StatusNoContent, nil, s.svc.RemoveImage(r.PathValue("code"), r.PathValue("name"))
	})
}
